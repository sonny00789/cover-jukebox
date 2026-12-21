import { createClient, type SupabaseClient, type RealtimeChannel } from '@supabase/supabase-js';

export type PartyTransportMode = 'supabase' | 'local';
export type PartyConnectionStatus = 'connecting' | 'connected' | 'error';

export interface PartyPresenceInfo {
  id: string;
  name: string;
  isHost: boolean;
}

export interface PartyMessage {
  type:
    | 'PEEK_ROOM'
    | 'ROOM_SNAPSHOT'
    | 'HELLO'
    | 'WELCOME'
    | 'NAME_TAKEN'
    | 'ANSWERED'
    | 'NEXT_QUESTION'
    | 'TRACK_ERROR'
    | 'REPLACE_QUESTION'
    | 'START_SYNC'
    | 'LEAVE'
    | 'ROOM_SETTINGS'
    | 'ROOM_FULL';
  player?: {
    id: string;
    name: string;
    isHost: boolean;
  };
  players?: PartyPresenceInfo[];
  requesterId?: string;
  playerId?: string;
  attemptedName?: string;
  takenNames?: string[];
  maxPlayers?: number;
  isCorrect?: boolean;
  score?: number;
  accuracy?: number;
  correctCount?: number;
  maxCombo?: number;
  questionIndex?: number;
  videoId?: string;
  errorCode?: number;
  reasonCode?: number;
  question?: any;
  payload?: any;
  settings?: any;
}

export interface PartyTransport {
  mode: PartyTransportMode;
  send: (msg: PartyMessage) => void;
  updatePresence?: (info: PartyPresenceInfo) => void;
  close: () => void;
}

let cachedSupabase: SupabaseClient | null | undefined;

export function isSupabaseConfigured(): boolean {
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  return Boolean(url && key);
}

function getSupabaseClient(): SupabaseClient | null {
  if (cachedSupabase !== undefined) return cachedSupabase;
  const url = import.meta.env.VITE_SUPABASE_URL?.trim();
  const key = import.meta.env.VITE_SUPABASE_ANON_KEY?.trim();
  if (!url || !key) {
    cachedSupabase = null;
    return null;
  }
  cachedSupabase = createClient(url, key, {
    realtime: { params: { eventsPerSecond: 10 } },
  });
  return cachedSupabase;
}

export function createPartyTransport(
  roomCode: string,
  onMessage: (msg: PartyMessage) => void,
  onStatusChange?: (status: PartyConnectionStatus) => void,
  presenceInfo?: PartyPresenceInfo,
  onPresenceLeave?: (playerIds: string[]) => void,
  onPresenceSync?: (onlinePlayers: PartyPresenceInfo[]) => void
): PartyTransport {
  const supabase = getSupabaseClient();

  if (supabase) {
    onStatusChange?.('connecting');
    const channelName = `holo_guess_party_${roomCode.toUpperCase()}`;
    const channel: RealtimeChannel = supabase.channel(channelName, {
      config: {
        broadcast: { self: false },
        presence: presenceInfo ? { key: presenceInfo.id } : undefined,
      },
    });

    const pendingQueue: PartyMessage[] = [];
    let isSubscribed = false;
    let latestPresence = presenceInfo;

    channel
      .on('broadcast', { event: 'party_msg' }, ({ payload }) => {
        if (payload && typeof payload === 'object') {
          onMessage(payload as PartyMessage);
        }
      })
      .on('presence', { event: 'sync' }, () => {
        if (!onPresenceSync) return;
        const state = channel.presenceState() as Record<string, any[]>;
        const online: PartyPresenceInfo[] = [];
        const seen = new Set<string>();
        Object.values(state || {}).forEach((metas) => {
          if (!Array.isArray(metas)) return;
          metas.forEach((m: any) => {
            if (m?.id && !seen.has(String(m.id))) {
              seen.add(String(m.id));
              online.push({
                id: String(m.id),
                name: String(m.name || '玩家'),
                isHost: Boolean(m.isHost),
              });
            }
          });
        });
        onPresenceSync(online);
      })
      .on('presence', { event: 'leave' }, ({ key, leftPresences }) => {
        const leftIds = new Set<string>();
        if (key) leftIds.add(String(key));
        if (Array.isArray(leftPresences)) {
          leftPresences.forEach((p: any) => {
            if (p?.id) leftIds.add(String(p.id));
          });
        }
        if (leftIds.size > 0) onPresenceLeave?.(Array.from(leftIds));
      })
      .subscribe(async (status) => {
        if (status === 'SUBSCRIBED') {
          isSubscribed = true;
          onStatusChange?.('connected');
          if (latestPresence) {
            try {
              await channel.track(latestPresence);
            } catch {
              // ignore
            }
          }
          while (pendingQueue.length > 0) {
            const msg = pendingQueue.shift()!;
            channel.send({ type: 'broadcast', event: 'party_msg', payload: msg });
          }
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT') {
          onStatusChange?.('error');
        }
      });

    return {
      mode: 'supabase',
      send: (msg) => {
        if (isSubscribed) {
          channel.send({ type: 'broadcast', event: 'party_msg', payload: msg });
        } else {
          pendingQueue.push(msg);
        }
      },
      updatePresence: (info) => {
        latestPresence = info;
        if (isSubscribed) {
          channel.track(info).catch(() => {});
        }
      },
      close: () => {
        try {
          supabase.removeChannel(channel);
        } catch {
          // ignore
        }
      },
    };
  }

  // Fallback: same-device BroadcastChannel
  onStatusChange?.('connected');
  const bc =
    typeof BroadcastChannel !== 'undefined'
      ? new BroadcastChannel(`holo_guess_party_${roomCode.toUpperCase()}`)
      : null;

  if (bc) {
    bc.onmessage = (ev) => {
      if (ev.data && typeof ev.data === 'object') {
        onMessage(ev.data as PartyMessage);
      }
    };
  }

  return {
    mode: 'local',
    send: (msg) => {
      try {
        bc?.postMessage(msg);
      } catch {
        // ignore
      }
    },
    close: () => {
      try {
        bc?.close();
      } catch {
        // ignore
      }
    },
  };
}
