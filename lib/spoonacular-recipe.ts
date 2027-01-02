import { connection } from "next/server";

const HOUR_MS = 60 * 60 * 1000;

type SpoonacularInformation = {
  summary?: unknown;
  instructions?: unknown;
  extendedIngredients?: { original?: string }[];
  analyzedInstructions?: { steps?: { step?: string }[] }[];
  diets?: unknown[];
  sourceName?: unknown;
  sourceUrl?: unknown;
};

export type SpoonacularRecipeText = {
  summary: string;
  ingredients: string[];
  instructions: string;
  tags: string[];
  sourceName: string;
  sourceUrl: string | null;
};

type CacheEntry = {
  expiresAt: number;
  value: SpoonacularRecipeText;
};

const recipeTextCache = new Map<number, CacheEntry>();

export const emptySpoonacularRecipeText: SpoonacularRecipeText = {
  summary: "",
  ingredients: [],
  instructions: "",
  tags: [],
  sourceName: "",
  sourceUrl: null,
};

export type SpoonacularRecipeFetch =
  | { kind: "cached"; text: SpoonacularRecipeText }
  | { kind: "response"; response: Response };

export async function fetchSpoonacularRecipe(
  id: number,
): Promise<SpoonacularRecipeFetch | null> {
  await connection();
  const now = Date.now();
  const cached = recipeTextCache.get(id);
  if (cached && cached.expiresAt > now) {
    return { kind: "cached", text: cached.value };
  }
  if (cached) {
    recipeTextCache.delete(id);
  }

  const apiKey = process.env.SPOONACULAR_API_KEY;
  if (!apiKey) {
    return null;
  }
  const url = new URL(`https://api.spoonacular.com/recipes/${id}/information`);
  const response = await fetch(url, {
    headers: { "x-api-key": apiKey },
    cache: "no-store",
  });
  if (!response.ok) {
    return null;
  }
  return { kind: "response", response };
}
export function spoonacularImageUrl(value: string | null) {
  if (!value || value.length > 500) {
    return null;
  }
  let parsed: URL;
  try {
    parsed = new URL(value);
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

function sourceNameFrom(value: unknown) {
  return typeof value === "string" ? value : "";
}
function sourceUrlFrom(value: unknown) {
  if (typeof value !== "string") {
    return null;
  }
  if (value.startsWith("http://") || value.startsWith("https://")) {
    return value;
  }
  return null;
}

export function recipeTextFromBody(
  id: number,
  body: unknown,
): SpoonacularRecipeText {
  const recipe = body as SpoonacularInformation;
  const value = {
    summary: plainText(recipe.summary),
    ingredients: ingredientLines(recipe.extendedIngredients),
    instructions: instructionText(recipe),
    tags: dietTags(recipe.diets),
    sourceName: sourceNameFrom(recipe.sourceName),
    sourceUrl: sourceUrlFrom(recipe.sourceUrl),
  };
  recipeTextCache.set(id, { expiresAt: Date.now() + HOUR_MS, value });
  return value;
}

export async function getSpoonacularRecipeText(
  id: number,
): Promise<SpoonacularRecipeText> {
  try {
    const loaded = await fetchSpoonacularRecipe(id);
    if (loaded == null) {
      return emptySpoonacularRecipeText;
    }
    if (loaded.kind === "cached") {
      return loaded.text;
    }
    return recipeTextFromBody(id, await loaded.response.json());
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) {
      return emptySpoonacularRecipeText;
    }
    throw error;
  }
}

function ingredientLines(items: { original?: string }[] | undefined) {
  if (!Array.isArray(items)) {
    return [];
  }
  return items
    .map((item) => (item.original ?? "").trim())
    .filter((line) => line.length > 0);
}

function dietTags(diets: unknown[] | undefined) {
  if (!Array.isArray(diets)) {
    return [];
  }
  return diets.filter(
    (tag): tag is string => typeof tag === "string" && tag.length > 0,
  );
}

function instructionText(recipe: SpoonacularInformation) {
  const html = plainText(recipe.instructions);
  if (html) {
    return html;
  }
  const groups = recipe.analyzedInstructions ?? [];
  return groups
    .flatMap((group) => group.steps ?? [])
    .map((step) => (step.step ?? "").trim())
    .filter((step) => step.length > 0)
    .join("\n\n");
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
