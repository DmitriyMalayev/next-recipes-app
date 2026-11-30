import path from "node:path";
import sql from "better-sqlite3";
import { notFound } from "next/navigation";
import { Metadata } from "next";

const db = sql(path.join(process.cwd(), "data/meals.db"));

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
export function createMeal(meal: Meal): void {
  insertMeal.run(meal);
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
