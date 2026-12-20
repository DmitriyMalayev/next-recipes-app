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
const db = sql(path.join(dataDir, "meals.db"));
db.prepare(
  `
  CREATE TABLE IF NOT EXISTS meals (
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

const getAllMeals = db.prepare("SELECT * FROM meals");
const getMealBySlug = db.prepare("SELECT * FROM meals WHERE slug = ?");
const getMealBySpoonacularIdStmt = db.prepare(
  "SELECT * FROM meals WHERE spoonacular_id = ?",
);
const insertMeal = db.prepare(
  "INSERT INTO meals (slug, title, image, summary, instructions, creator, creator_email, tags, ingredients, source_name, source_url, spoonacular_id) VALUES (@slug, @title, @image, @summary, @instructions, @creator, @creator_email, @tags, @ingredients, @source_name, @source_url, @spoonacular_id)",
);

export type Meal = {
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

export function getMeals(): Meal[] {
  return getAllMeals.all() as Meal[];
}
export function getMealDetails(slug: string): Meal | undefined {
  return getMealBySlug.get(slug) as Meal | undefined;
}

export function getMealBySpoonacularId(id: number): Meal | undefined {
  return getMealBySpoonacularIdStmt.get(id) as Meal | undefined;
}
function uniqueSlug(base: string) {
  if (!base) {
    return null;
  }
  let slug = base;
  let suffix = 2;
  while (getMealDetails(slug)) {
    if (suffix > 100) {
      return null;
    }
    slug = `${base}-${suffix}`;
    suffix += 1;
  }
  return slug;
}
export function createMeal(
  meal: Omit<Meal, "created_at" | "updated_at">,
): string {
  db.exec("BEGIN IMMEDIATE");
  try {
    const slug = uniqueSlug(meal.slug);
    if (!slug) {
      throw new Error("Could not allocate a slug");
    }
    insertMeal.run({ ...meal, slug });
    db.exec("COMMIT");
    return slug;
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}
const updateMealSourceStmt = db.prepare(
  "UPDATE meals SET source_name = ?, source_url = ? WHERE slug = ?",
);

export function updateMealSource(
  slug: string,
  sourceName: string,
  sourceUrl: string | null,
): void {
  updateMealSourceStmt.run(sourceName, sourceUrl, slug);
}
export const requireMeal = cache(function requireMeal(slug: string): Meal {
  const meal = getMealDetails(slug);
  if (!meal) notFound();
  return meal;
});
export function getMealMetadata(slug: string): Promise<Metadata> {
  const meal = requireMeal(slug);

  const description =
    meal.spoonacular_id == null
      ? meal.summary
      : "Saved recipe. The details load from Spoonacular when you open it.";
  return Promise.resolve({ title: meal.title, description });
}

function ensureSpoonacularColumn() {
  const columns = db.prepare("PRAGMA table_info(meals)").all() as {
    name: string;
  }[];
  if (!columns.some((column) => column.name === "spoonacular_id")) {
    db.exec("ALTER TABLE meals ADD COLUMN spoonacular_id INTEGER");
  }
  if (!columns.some((column) => column.name === "source_name")) {
    db.exec("ALTER TABLE meals ADD COLUMN source_name TEXT");
  }
  if (!columns.some((column) => column.name === "source_url")) {
    db.exec("ALTER TABLE meals ADD COLUMN source_url TEXT");
  }
  db.exec(
    "CREATE UNIQUE INDEX IF NOT EXISTS meals_spoonacular_id ON meals (spoonacular_id) WHERE spoonacular_id IS NOT NULL",
  );
}

function removeStoredSpoonacularText() {
  const copies = db
    .prepare(
      "SELECT image FROM meals WHERE creator = 'Spoonacular' AND creator_email = 'saved@example.com' AND spoonacular_id IS NULL",
    )
    .all() as { image: string }[];
  for (const copy of copies) {
    deleteUploadedImage(copy.image);
  }
  db.prepare(
    "DELETE FROM meals WHERE creator = 'Spoonacular' AND creator_email = 'saved@example.com' AND spoonacular_id IS NULL",
  ).run();
  db.prepare(
    `UPDATE meals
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
        .prepare("SELECT image FROM meals WHERE image LIKE '/uploads/%'")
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
