-- Dynamic Projects CMS: homepage display controls for projects.
-- Additive only: two columns on the existing projects table.
-- Content fields live in the draft/published JSON columns (no new tables).
-- Manual rollback:
--   ALTER TABLE projects DROP COLUMN show_on_homepage;
--   ALTER TABLE projects DROP COLUMN homepage_position;
--   DELETE FROM schema_migrations WHERE name = '0007_project_homepage.sql';

ALTER TABLE projects ADD COLUMN IF NOT EXISTS show_on_homepage TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS homepage_position INT NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS projects_homepage_idx ON projects (show_on_homepage, homepage_position);
