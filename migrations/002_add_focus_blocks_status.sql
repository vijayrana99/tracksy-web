-- Migration: add_status_to_focus_blocks
-- Add status column to focus_blocks table

ALTER TABLE focus_blocks ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'scheduled';

-- Back-fill: all existing blocks were implicitly scheduled
UPDATE focus_blocks SET status = 'scheduled' WHERE status IS NULL;

-- Create index for querying by status
CREATE INDEX IF NOT EXISTS idx_focus_blocks_user_status ON focus_blocks (user_id, status);
