# DEPLOYMENT NOTE — Dynamic Projects CMS

**Branch:** `feat/dynamic-projects-cms` → commit `84c1b69`
**ZIP:** `~/workspace/faisalhossen-dynamic-projects.zip` (9.8 MB, SHA-256 `4434df1393a04619…`)
**Deploy:** Hostinger → Add Website → Deploy Web App → Upload ZIP (source ZIP, per standing checklist).

## ⚠️ IMPORTANT — base branch note

This branch was created from the local working tree which already contained the
Website Health Audit work (branch `feat/website-health-audit`, not yet on GitHub
`main`). The ZIP therefore **includes** the Health Audit feature — deploying it
keeps the currently-deployed Health Audit intact. A ZIP built from GitHub `main`
alone would remove it.

## Database migration (REQUIRED, run once via SSH)

Apply `db/migrations/0007_project_homepage.sql` (additive only — two columns on
`projects`, no data loss), then record it:

```sql
ALTER TABLE projects ADD COLUMN IF NOT EXISTS show_on_homepage TINYINT(1) NOT NULL DEFAULT 0;
ALTER TABLE projects ADD COLUMN IF NOT EXISTS homepage_position INT NOT NULL DEFAULT 0;
CREATE INDEX IF NOT EXISTS projects_homepage_idx ON projects (show_on_homepage, homepage_position);
INSERT INTO schema_migrations(name) VALUES('0007_project_homepage.sql');
```

Migration `0006_health_audits.sql` is already applied on production.

## Seed existing projects (REQUIRED once, after deploy)

The 3 existing projects (peoria-hardwood-floors, nicola, ai-flooring-visualizer)
must be imported into the CMS so they remain public and become editable:

```
DATABASE_URL='<production-url>' pnpm db:seed-projects
```

This inserts them as `published` with `show_on_homepage=1`, preserving slugs,
URLs, content, and image references. Idempotent — safe to re-run.

## Verification results (local, 2026-10-15)

- New tests: 12/12 pass (conditional-rendering utils, CMS schema validation,
  file-project backward compatibility).
- Full suite: 158 pass, 0 fail (44 DB-dependent skipped, no DB available).
- `npx tsc --noEmit`: clean.
- `npm run build`: success, all routes generated.
- Live-production verification: NOT performed (no deploy by agent).

## Behavior after deploy

- Public `/work`, `/work/[slug]`, and homepage keep showing the 3 existing
  projects exactly as before (file fallback is automatic until seeding).
- After seeding, the dashboard (Faisal's Room → Projects) lists all 3 as
  Published; edits, publish/unpublish/archive, and homepage selection take
  effect on the public site immediately (with Next.js revalidation).
- `CONTENT_SOURCE=files` is unchanged; pages/settings keep their file gate.
  Projects are DB-driven when published rows exist.

## Manual steps for the owner

1. Deploy the ZIP via Hostinger (build command `pnpm run build`, Node 22.x).
2. Run migration 0007 via SSH (see above).
3. Run `pnpm db:seed-projects` with the production DATABASE_URL.
4. Open Faisal's Room → Projects and confirm the 3 projects show as Published.
5. (Optional) Toggle homepage flags / order per project.

## Known limitations

- Media picker in the project editor accepts asset paths and `media:<uuid>`
  references; the full media-library browser is not embedded in the editor.
- Responsive/visual check at 1440/768/390px was not render-tested in this
  environment (no browser automation available); CSS follows existing
  responsive patterns.
- New project URLs only appear in the sitemap after publish (revalidated).
