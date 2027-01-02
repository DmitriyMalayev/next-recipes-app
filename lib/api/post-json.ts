export type RecipeHit = {
  id: number;
  title: string;
  image?: string;
  sourceName?: string;
  sourceUrl?: string | null;
};
export async function readFailureMessage(
  response: Response,
  messages: Record<string, string>,
  fallback: string,
) {
  try {
    const data = (await response.json()) as { message?: unknown };
    if (typeof data.message === "string" && messages[data.message]) {
      return messages[data.message];
    }
  } catch {
    return fallback;
  }
  return fallback;
}

type PostJsonResult<T> = { ok: true; data: T } | { ok: false; message: string };
export async function postJson<T>(
  url: string,
  body: unknown,
  messages: Record<string, string>,
  fallback: string,
): Promise<PostJsonResult<T>> {
  const response = await fetch(url, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify(body),
  });
  if (!response.ok) {
    return {
      ok: false,
      message: await readFailureMessage(response, messages, fallback),
    };
  }
  return { ok: true, data: (await response.json()) as T };
}
export function normalizeRecipeHit(recipe: RecipeHit): RecipeHit {
  return {
    ...recipe,
    sourceName: recipe.sourceName ?? "Spoonacular",
    sourceUrl: recipe.sourceUrl ?? null,
  };
}
