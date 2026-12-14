import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { type NextRequest } from "next/server";
import slugify from "slugify";
import { createMeal, getMealDetails } from "@/lib/meals";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const id = body && typeof body.id === "number" ? body.id : null;
  if (!id) {
    return Response.json({ message: "Missing recipe id" }, { status: 400 });
  }
  const apiKey = process.env.SPOONACULAR_API_KEY;
  if (!apiKey) {
    return Response.json({ message: "Missing API key" }, { status: 500 });
  }
  try {
    const info = new URL(
      `https://api.spoonacular.com/recipes/${id}/information`,
    );
    const response = await fetch(info, {
      headers: { "x-api-key": apiKey },
      cache: "no-store",
    });
    if (!response.ok) {
      return Response.json(
        { message: "Spoonacular request failed" },
        { status: 502 },
      );
    }
    const recipe = await response.json();
    const title = String(recipe.title ?? "").trim();
    const base = slugify(title, { lower: true, strict: true });
    if (!base) {
      return Response.json(
        { message: "Recipe has no title" },
        { status: 502 },
      );
    }
    const slug = freeSlug(base);
    if (!slug) {
      return Response.json(
        { message: "Could not save the recipe" },
        { status: 502 },
      );
    }
    const image = await saveImage(String(recipe.image ?? ""));
    const summary = plainText(recipe.summary);
    const ingredients = Array.isArray(recipe.extendedIngredients)
      ? recipe.extendedIngredients
          .map((item: { original?: string }) => item.original ?? "")
          .filter(Boolean)
          .join("\n")
      : "";
    const instructions = plainText(recipe.instructions);
    const tags = Array.isArray(recipe.diets) ? recipe.diets.join(", ") : "";
    createMeal({
      slug,
      title,
      image,
      summary,
      instructions,
      ingredients,
      creator: "Spoonacular",
      creator_email: "saved@example.com",
      tags,
    });
    revalidatePath("/meals");
    return Response.json({ slug });
  } catch (error) {
    unstable_rethrow(error);
    return Response.json(
      { message: "Could not save the recipe" },
      { status: 502 },
    );
  }
}

async function saveImage(remote: string) {
  const parsed = new URL(remote);
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "img.spoonacular.com"
  ) {
    throw new Error("Unexpected image host");
  }
  const imageResponse = await fetch(parsed);
  if (!imageResponse.ok) {
    throw new Error("Image download failed");
  }
  const fileName = `${Date.now()}-${randomUUID()}.jpg`;
  const dir = path.join(process.cwd(), "public", "uploads");
  await fs.mkdir(dir, { recursive: true });
  await fs.writeFile(
    path.join(dir, fileName),
    Buffer.from(await imageResponse.arrayBuffer()),
  );
  return `/uploads/${fileName}`;
}

function freeSlug(base: string) {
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

function plainText(value: unknown) {
  return String(value ?? "")
    .replace(/<br\s*\/?>/gi, "\n")
    .replace(/<\/(p|div|li|h[1-6])>/gi, "\n")
    .replace(/<[^>]+>/g, "")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/[ \t]+\n/g, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}
