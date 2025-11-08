-- Add support for multiple images in portfolio projects
ALTER TABLE portfolio_projects 
ADD COLUMN IF NOT EXISTS images text[] DEFAULT '{}';

-- Add cover_image column for the main project image
ALTER TABLE portfolio_projects 
ADD COLUMN IF NOT EXISTS cover_image text;