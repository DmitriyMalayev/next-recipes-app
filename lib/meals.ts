import path from "node:path";
import sql from "better-sqlite3";
import { notFound } from "next/navigation";
import { Metadata } from "next";

const db = sql(path.join(process.cwd(), "data/meals.db"));
db.pragma("busy_timeout = 5000");
const getAllMeals = db.prepare("SELECT * FROM meals");
const getMealBySlug = db.prepare("SELECT * FROM meals WHERE slug = ?");
const insertMeal = db.prepare(
  "INSERT INTO meals (slug, title, image, summary, instructions, creator, creator_email, tags, ingredients) VALUES (@slug, @title, @image, @summary, @instructions, @creator, @creator_email, @tags, @ingredients)",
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
  created_at: string;
  updated_at: string;
};

export function getMeals(): Meal[] {
  return getAllMeals.all() as Meal[];
}
export function getMealDetails(slug: string): Meal | undefined {
  return getMealBySlug.get(slug) as Meal | undefined;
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
): void {
  db.exec("BEGIN IMMEDIATE");
  try {
    const slug = uniqueSlug(meal.slug);
    if (!slug) {
      throw new Error("Could not allocate a slug");
    }
    insertMeal.run({ ...meal, slug });
    db.exec("COMMIT");
  } catch (error) {
    db.exec("ROLLBACK");
    throw error;
  }
}

export function requireMeal(slug: string): Meal {
  const meal = getMealDetails(slug);
  if (!meal) notFound();
  return meal;
}
export function getMealMetadata(slug: string): Promise<Metadata> {
  const meal = requireMeal(slug);
  return Promise.resolve({ title: meal.title, description: meal.summary });
}
