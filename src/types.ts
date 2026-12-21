export type BranchKey = 'ALL' | 'hololive' | 'HOLOSTARS';

export type SongTypeFilter = 'all' | 'original' | 'cover';
export type PlayOffsetMode = 'vocal' | 'verse' | 'intro';

export interface CoverSong {
  id: string; // 11-char YouTube video ID
  title: string;
  jpTitle?: string;
  type: 'original' | 'cover';
  originalArtist?: string;
  talent: string;
  displayTalent?: string; // Full credit for multi-member collabs (e.g. "Mori Calliope × Gawr Gura")
  isCollab?: boolean; // True for multi-member / duet / unit collaborations
  branch: 'hololive' | 'HOLOSTARS';
  gen: string;
  emoji: string;
  year: number;
  duration?: number; // Verified YouTube video duration in seconds (for accurate vocal/verse start cue)
}

export interface CoverTalent {
  name: string;
  branch: 'hololive' | 'HOLOSTARS';
  gen: string;
  emoji: string;
  retired: boolean;
  originalCount: number;
  coverCount: number;
  totalSongs: number;
}

export interface CoverCatalog {
  generatedAt: string;
  source: string;
  totalTalents: number;
  totalSongs: number;
  totalOriginals: number;
  totalCovers: number;
  branches: Record<string, { talents: number; original: number; cover: number }>;
  talents: CoverTalent[];
  songs: CoverSong[];
}

export interface QuizQuestion {
  answer: CoverSong;
  options: CoverSong[];
}

export interface AnswerRecord {
  question: QuizQuestion;
  chosenId: string | null; // null = timeout / skipped
  isCorrect: boolean;
  pointsEarned: number;
  stageUsed: number; // 0=1s, 1=3s, 2=5s, 3=10s, 4=15s
  responseMs?: number; // Exact reaction time in milliseconds from audio start to answer
}

export interface GameSettings {
  branch: BranchKey;
  genFilter: string; // '' = all groups/units in selected branch
  songType: SongTypeFilter;
  includeCollabs: boolean; // False by default (solo songs only)
  yearRange: string;
  questionCount: number;
  timeLimit: number | null;
  playOffset: PlayOffsetMode;
  talentFilter: string; // '' = all talents
  maxPlayers: number;
}
