import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sql from "better-sqlite3";
import { Metadata } from "next";
import { notFound } from "next/navigation";
const TEN_MINUTES_MS = 10 * 60 * 1000;
import { cache } from "react";
function projectRoot(start: string) {
  let dir = path.resolve(start);
  const filesystemRoot = path.parse(dir).root;
  while (dir !== filesystemRoot) {
    if (fs.existsSync(path.join(dir, "package.json"))) {
      return dir;
    }
    dir = path.dirname(dir);
  }
  throw new Error(`Could not find package.json above ${start}`);
}
export const root = projectRoot(fileURLToPath(import.meta.url));
const uploadsPath = path.join(root, "public", "uploads");
const dataDir = path.join(root, "data");

fs.mkdirSync(dataDir, { recursive: true });
const db = sql(path.join(dataDir, "recipes.db"));
db.prepare(
  `
  CREATE TABLE IF NOT EXISTS recipes (
    slug TEXT PRIMARY KEY,
    title TEXT NOT NULL,
    image TEXT NOT NULL,
    summary TEXT NOT NULL,
    instructions TEXT NOT NULL,
    creator TEXT NOT NULL,
    creator_email TEXT NOT NULL,
    tags TEXT NOT NULL,
    ingredients TEXT NOT NULL,
    spoonacular_id INTEGER,
    source_name TEXT,
    source_url TEXT,
    created_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
  )
`,
).run();

db.pragma("busy_timeout = 5000");
ensureSpoonacularColumn();
removeStoredSpoonacularText();
sweepOrphanedUploads();

const getRecipeBySlug = db.prepare("SELECT * FROM recipes WHERE slug = ?");
const getRecipeBySpoonacularIdStmt = db.prepare(
  "SELECT * FROM recipes WHERE spoonacular_id = ?",
);
const insertRecipe = db.prepare(
  "INSERT INTO recipes (slug, title, image, summary, instructions, creator, creator_email, tags, ingredients, source_name, source_url, spoonacular_id) VALUES (@slug, @title, @image, @summary, @instructions, @creator, @creator_email, @tags, @ingredients, @source_name, @source_url, @spoonacular_id)",
);

const getAllRecipes = db.prepare(
  "SELECT * FROM recipes ORDER BY created_at ASC, slug ASC",
);
const getRecipesPage = db.prepare(
  "SELECT * FROM recipes ORDER BY created_at ASC, slug ASC LIMIT ? OFFSET ?",
);
const updateRecipeSourceStmt = db.prepare(
  "UPDATE recipes SET source_name = ?, source_url = ? WHERE slug = ?",
);

export type Recipe = {
  slug: string;
  title: string;
  image: string;
  summary: string;
  instructions: string;
  creator: string;
  creator_email: string;
  tags: string;
  ingredients: string;
  source_name?: string | null;
  source_url?: string | null;
  spoonacular_id: number | null;
  created_at: string;
  updated_at: string;
};

export function getRecipeDetails(slug: string): Recipe | undefined {
  return getRecipeBySlug.get(slug) as Recipe | undefined;
}

export function getRecipeCount(): number {
  return db.prepare("SELECT COUNT(*) FROM recipes").pluck().get() as number;
}

export function getRecipes(limit?: number, offset = 0): Recipe[] {
  if (limit == null) {
    return getAllRecipes.all() as Recipe[];
  }
  if (!Number.isInteger(limit) || limit <= 0) {
    return [];
  }
  const safeOffset = Number.isInteger(offset) && offset >= 0 ? offset : 0;
  return getRecipesPage.all(limit, safeOffset) as Recipe[];
}

export function getRecipeBySpoonacularId(id: number): Recipe | undefined {
  return getRecipeBySpoonacularIdStmt.get(id) as Recipe | undefined;
}
function uniqueSlug(base: string) {
  if (!base) {
    return null;
  }
  let slug = base;
  let suffix = 2;
  while (getRecipeDetails(slug)) {
    if (suffix > 100) {
      return null;
    }
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}
export function createRecipe(
  recipe: Omit<Recipe, "created_at" | "updated_at">,
): string {
  db.exec("BEGIN IMMEDIATE");
  try {
    const slug = uniqueSlug(recipe.slug);
    if (!slug) {
      throw new Error("Could not allocate a slug");
    }
    insertRecipe.run({ ...recipe, slug });
    db.exec("COMMIT");
    return slug;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function updateRecipeSource(
  slug: string,
  sourceName: string,
  sourceUrl: string | null,
): void {
  updateRecipeSourceStmt.run(sourceName, sourceUrl, slug);
}
export const requireRecipe = cache(function requireRecipe(
  slug: string,
): Recipe {
  const recipe = getRecipeDetails(slug);
  if (!recipe) notFound();
  return recipe;
});
export function getRecipeMetadata(slug: string): Promise<Metadata> {
  const recipe = requireRecipe(slug);

  const description =
    recipe.spoonacular_id == null
      ? recipe.summary
      : "Saved recipe. The details load from Spoonacular when you open it.";
  return Promise.resolve({ title: recipe.title, description });
}

function ensureSpoonacularColumn() {
  const columns = db.prepare("PRAGMA table_info(recipes)").all() as {
    name: string;
  }[];
  if (!columns.some((column) => column.name === "spoonacular_id")) {
    db.exec("ALTER TABLE recipes ADD COLUMN spoonacular_id INTEGER");
  }
  if (!columns.some((column) => column.name === "source_name")) {
    db.exec("ALTER TABLE recipes ADD COLUMN source_name TEXT");
  }
  if (!columns.some((column) => column.name === "source_url")) {
    db.exec("ALTER TABLE recipes ADD COLUMN source_url TEXT");
  }
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS recipes_spoonacular_id ON recipes (spoonacular_id) WHERE spoonacular_id IS NOT NULL",
  );
}

function removeStoredSpoonacularText() {
  const copies = db
    .prepare(
      "SELECT image FROM recipes WHERE creator = 'Spoonacular' AND creator_email = 'saved@example.com' AND spoonacular_id IS NULL",
    )
    .all() as { image: string }[];
  for (const copy of copies) {
    deleteUploadedImage(copy.image);
  }
  db.prepare(
    "DELETE FROM recipes WHERE creator = 'Spoonacular' AND creator_email = 'saved@example.com' AND spoonacular_id IS NULL",
  ).run();
  db.prepare(
    `UPDATE recipes
     SET summary = '', instructions = '', ingredients = '', tags = ''
     WHERE spoonacular_id IS NOT NULL
       AND (summary <> '' OR instructions <> '' OR ingredients <> '' OR tags <> '')`,
  ).run();
}
function sweepOrphanedUploads() {
  if (!fs.existsSync(uploadsPath)) {
    return;
  }
  const referenced = Array.from(
    new Set(
      db
        .prepare("SELECT image FROM recipes WHERE image LIKE '/uploads/%'")
        .all() as { image: string }[],
    ).values(),
  ).map((row) => row.image);
  const now = Date.now();
  for (const name of fs.readdirSync(uploadsPath)) {
    const storedPath = `/uploads/${name}`;
    if (referenced.includes(storedPath)) {
      continue;
    }
    const stat = fs.statSync(path.join(uploadsPath, name));

    if (now - stat.mtimeMs < TEN_MINUTES_MS) {
      continue;
    }
    fs.rmSync(path.join(uploadsPath, name));
  }
}
function deleteUploadedImage(image: string) {
  const prefix = "/uploads/";
  if (!image.startsWith(prefix)) {
    return;
  }
  const fileName = path.basename(image);
  if (fileName !== image.slice(prefix.length)) {
    return;
  }
  fs.rmSync(path.join(root, "public", "uploads", fileName), {
    force: true,
  });
}
