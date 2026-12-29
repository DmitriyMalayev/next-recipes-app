import path from "node:path";
import sql from "better-sqlite3";
import { fileURLToPath } from "node:url";
import { slugify } from "../lib/slugify.ts";
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const db = sql(path.join(__dirname, "..", "data", "recipes.db"));
db.pragma("busy_timeout = 5000");

const rows = db.prepare("SELECT slug, title FROM recipes").all();
const taken = new Set();
const updates = [];

function uniqueSlug(base) {
  if (!base) {
    return null;
  }
  let slug = base;
  let suffix = 2;
  while (taken.has(slug)) {
    if (suffix > 100) {
      return null;
    }
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

for (const row of rows) {
  const next = uniqueSlug(slugify(row.title));
  if (!next) {
    throw new Error(`Could not slugify ${row.title}`);
  }
  taken.add(next);
  if (next !== row.slug) {
    updates.push({ from: row.slug, to: next });
  }
}

const update = db.prepare("UPDATE recipes SET slug = ? WHERE slug = ?");
db.exec("BEGIN IMMEDIATE");
try {
  for (const row of updates) {
    update.run(row.to, row.from);
  }
  db.exec("COMMIT");
} catch (error) {
  db.exec("ROLLBACK");
  throw error;
}

console.log(`Updated ${updates.length} slugs`);
