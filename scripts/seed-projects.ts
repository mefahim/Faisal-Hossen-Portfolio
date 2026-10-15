/**
 * Dynamic Projects CMS — seed existing file projects into the database.
 *
 * Imports the verified file projects (@/content/projects) as published
 * records, preserving slugs, URLs, content, and image references.
 * Idempotent: existing slugs are updated, never duplicated.
 *
 * Usage: DATABASE_URL=... npx tsx scripts/seed-projects.ts
 */
import { randomUUID } from "node:crypto";
import mysql from "mysql2/promise";
import { projects } from "../content/projects";

const connectionString = process.env.DATABASE_URL;
if (!connectionString) throw new Error("DATABASE_URL is required.");

async function main() {
  const pool = mysql.createPool({ uri: connectionString, connectionLimit: 1 });
  const client = await pool.getConnection();
  try {
    for (const [index, project] of projects.entries()) {
      const published = JSON.stringify(project);
      await client.query(
        `INSERT INTO projects(id,slug,status,position,show_on_homepage,homepage_position,draft,published,published_at)
         VALUES($1,$2,'published',$3,1,$3,$4,$4,NOW(3))
         ON DUPLICATE KEY UPDATE
           status='published', position=VALUES(position),
           show_on_homepage=VALUES(show_on_homepage), homepage_position=VALUES(homepage_position),
           draft=VALUES(draft), published=VALUES(published), published_at=VALUES(published_at)`,
        [randomUUID(), project.slug, index, published]
      );
      console.log(`Seeded: ${project.slug}`);
    }
    console.log("Done. All file projects are published in the CMS.");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((error: unknown) => {
  console.error(error instanceof Error ? error.message : "Seed failed.");
  process.exitCode = 1;
});
