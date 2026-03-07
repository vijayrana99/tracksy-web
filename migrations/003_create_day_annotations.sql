-- Migration: create_day_annotations_table
-- Table for user notes/annotations on specific dates

CREATE TABLE IF NOT EXISTS day_annotations (
  user_id    UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  date       DATE NOT NULL,
  note_text  TEXT NOT NULL CHECK (char_length(note_text) <= 200),
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW(),
  PRIMARY KEY (user_id, date)
);

CREATE INDEX IF NOT EXISTS idx_day_annotations_user_date ON day_annotations (user_id, date DESC);
