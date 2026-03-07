-- Migration: add_is_custom_source_to_site_categories
-- Add is_custom and source columns to site_categories table

ALTER TABLE site_categories ADD COLUMN IF NOT EXISTS is_custom BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE site_categories ADD COLUMN IF NOT EXISTS source TEXT NOT NULL DEFAULT 'auto';

-- Back-fill: all existing rows were auto-assigned
UPDATE site_categories SET source = 'auto', is_custom = FALSE
  WHERE source IS NULL OR is_custom IS NULL;
