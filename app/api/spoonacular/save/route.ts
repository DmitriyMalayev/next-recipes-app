import { revalidatePath } from "next/cache";
import { unstable_rethrow } from "next/navigation";
import { type NextRequest } from "next/server";
import slugify from "slugify";
import {
  createRecipe,
  getRecipeBySpoonacularId,
  updateRecipeSource,
} from "@/lib/recipes";

export async function POST(request: NextRequest) {
  const body = await request.json().catch(() => null);
  const record = body && typeof body === "object" ? body : null;
  const id = recipeId(record);
  const title = recipeTitle(record);
  const image = spoonacularImageUrl(record);
  if (!id || !title || !image) {
    return Response.json({ message: "Missing recipe" }, { status: 400 });
  }
  const slug = slugify(title, { lower: true, strict: true });
  if (!slug) {
    return Response.json({ message: "Recipe has no title" }, { status: 400 });
  }

  const sourceName =
    typeof body?.sourceName === "string" ? body.sourceName : "Spoonacular";
  const sourceUrl = httpSourceUrl(body?.sourceUrl);

  const existing = getRecipeBySpoonacularId(id);
  if (existing) {
    updateRecipeSource(existing.slug, sourceName, sourceUrl);
    revalidatePath("/recipes");
    revalidatePath(`/recipes/${existing.slug}`);
    return Response.json({ slug: existing.slug });
  }
  try {
    const savedSlug = createRecipe({
      slug,
      title,
      image,
      summary: "",
      instructions: "",
      ingredients: "",
      creator: "Spoonacular",
      creator_email: "",
      tags: "",
      spoonacular_id: id,
      source_name: sourceName,
      source_url: sourceUrl,
      
    });
    revalidatePath("/recipes");
    revalidatePath(`/recipes/${savedSlug}`);
    return Response.json({ slug: savedSlug });
  } catch (error) {
    unstable_rethrow(error);
    const saved = getRecipeBySpoonacularId(id);
    if (saved) {
      updateRecipeSource(saved.slug, sourceName, sourceUrl);
      revalidatePath("/recipes");
      revalidatePath(`/recipes/${saved.slug}`);
      return Response.json({ slug: saved.slug });
    }
    return Response.json(
      { message: "Could not save the recipe" },
      { status: 502 },
    );
  }
}

function httpSourceUrl(value: unknown): string | null {
  if (typeof value !== "string") {
    return null;
  }
  if (value.startsWith("https://") || value.startsWith("http://")) {
    return value;
  }
  return null;
}

function recipeId(body: object | null) {
  const id = body && "id" in body ? body.id : null;
  if (typeof id !== "number" || !Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

function recipeTitle(body: object | null) {
  const title = body && "title" in body ? body.title : null;
  if (typeof title !== "string") {
    return null;
  }
  const cleaned = title.trim().replace(/\s+/g, " ");
  if (!cleaned || cleaned.length > 300) {
    return null;
  }
  return cleaned;
}

function spoonacularImageUrl(body: object | null) {
  const image = body && "image" in body ? body.image : null;
  if (typeof image !== "string" || image.length > 500) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(image);
  } catch {
    return null;
  }
  if (
    parsed.protocol !== "https:" ||
    parsed.hostname !== "img.spoonacular.com" ||
    parsed.username ||
    parsed.password ||
    parsed.pathname === "/"
  ) {
    return null;
  }
  return parsed.href;
}
