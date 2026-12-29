import { mkdirSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sql from "better-sqlite3";
import { slugify } from "../lib/slugify.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const dataDir = path.join(__dirname, "..", "data");
mkdirSync(dataDir, { recursive: true });
const db = sql(path.join(dataDir, "recipes.db"));
db.pragma("busy_timeout = 5000");

db.prepare(
  `
  CREATE TABLE IF NOT EXISTS recipes (
    slug TEXT PRIMARY KEY,
    spoonacular_id INTEGER,
    title TEXT NOT NULL,
    image TEXT NOT NULL,
    summary TEXT NOT NULL,
    instructions TEXT NOT NULL,
    creator TEXT NOT NULL,
    creator_email TEXT NOT NULL,
    tags TEXT NOT NULL,
    ingredients TEXT NOT NULL,
    source_name TEXT,
    source_url TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`,
).run();

db.exec(
  "CREATE UNIQUE INDEX IF NOT EXISTS recipes_spoonacular_id ON recipes (spoonacular_id) WHERE spoonacular_id IS NOT NULL",
);

function uniqueSlug(base) {
  if (!base) {
    return null;
  }
  let slug = base;
  let suffix = 2;
  const taken = db.prepare("SELECT 1 FROM recipes WHERE slug = ?");
  while (taken.get(slug)) {
    if (suffix > 100) {
      return null;
    }
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}

async function fetchSeedRecipes() {
  const already = db
    .prepare("SELECT 1 FROM recipes WHERE spoonacular_id IS NOT NULL LIMIT 1")
    .get();
  if (already) {
    return [];
  }

  const apiKey = process.env.SPOONACULAR_API_KEY;
  if (!apiKey) {
    return [];
  }

  const url = new URL("https://api.spoonacular.com/recipes/complexSearch");
  url.searchParams.set("number", "100");
  const response = await fetch(url, {
    headers: { "x-api-key": apiKey },
  });
  if (!response.ok) {
    return [];
  }
  const payload = await response.json();
  const results = Array.isArray(payload.results) ? payload.results : [];
  function isSeedRecipe(item) {
    return (
      typeof item.id === "number" &&
      typeof item.title === "string" &&
      typeof item.image === "string" &&
      item.image.startsWith("https://img.spoonacular.com/")
    );
  }
  return results.flatMap((item) => {
    if (!isSeedRecipe(item)) {
      return [];
    } else {
      return [{ id: item.id, title: item.title, image: item.image }];
    }
  });
}

async function initData() {
  const insertRecipe = db.prepare(`
    INSERT INTO recipes (
      slug,
      spoonacular_id,
      title,
      image,
      summary,
      instructions,
      creator,
      creator_email,
      tags,
      ingredients
    )
   VALUES (
  @slug,
  @spoonacular_id,
  @title,
  @image,
  @summary,
  @instructions,
  @creator,
  @creator_email,
  @tags,
  @ingredients
)
`);

  const recipes = await fetchSeedRecipes();
  if (recipes.length > 0) {
    try {
      db.exec("BEGIN IMMEDIATE");
      for (const recipe of recipes) {
        const slug = uniqueSlug(slugify(recipe.title));
        if (!slug) {
          continue;
        }
        insertRecipe.run({
          slug,
          spoonacular_id: recipe.id,
          title: recipe.title,
          image: recipe.image,
          summary: "",
          instructions: "",
          creator: "Spoonacular",
          creator_email: "",
          tags: "",
          ingredients: "",
        });
      }
      db.exec("COMMIT");
    } catch (error) {
      if (db.inTransaction) {
        db.exec("ROLLBACK");
      }
      throw error;
    }
  }
  console.log(`Inserted ${recipes.length} recipes`);
}
(async () => {
  await initData();
  process.exit(0);
})().catch((error) => {
  console.error(error);
  process.exit(1);
});
