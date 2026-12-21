-- Who's COVER? Global Leaderboard Schema (Cloudflare D1 / SQLite)
-- Fine-grained categorization matching all 9 Lobby Panel settings:
-- branch, song_type, include_collabs, talent_filter (Oshi), gen_filter (Unit),
-- question_count, time_limit, year_range, play_offset.
CREATE TABLE IF NOT EXISTS leaderboard_entries (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  run_id TEXT NOT NULL UNIQUE,
  board_key TEXT NOT NULL,
  player_name TEXT NOT NULL,
  score INTEGER NOT NULL,
  accuracy INTEGER NOT NULL,
  correct_count INTEGER NOT NULL,
  question_count INTEGER NOT NULL,
  max_combo INTEGER NOT NULL,
  rank_badge TEXT NOT NULL,
  rank_title TEXT NOT NULL,
  branch TEXT NOT NULL DEFAULT 'ALL',
  song_type TEXT NOT NULL DEFAULT 'all',
  include_collabs INTEGER NOT NULL DEFAULT 0,
  talent_filter TEXT NOT NULL DEFAULT '',
  gen_filter TEXT NOT NULL DEFAULT '',
  time_limit INTEGER NOT NULL DEFAULT 0,
  year_range TEXT NOT NULL DEFAULT '2017-2026',
  play_offset TEXT NOT NULL DEFAULT 'vocal',
  filter_tag TEXT NOT NULL DEFAULT 'hololive production',
  mode TEXT NOT NULL DEFAULT 'solo',
  fastest_song TEXT DEFAULT '',
  fastest_ms INTEGER DEFAULT NULL,
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

CREATE INDEX IF NOT EXISTS idx_lb_board_key_rank
  ON leaderboard_entries (board_key, score DESC, accuracy DESC, max_combo DESC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_lb_global_rank
  ON leaderboard_entries (score DESC, accuracy DESC, max_combo DESC, created_at ASC);

CREATE INDEX IF NOT EXISTS idx_lb_branch_gen_q
  ON leaderboard_entries (branch, gen_filter, question_count, score DESC, accuracy DESC);
