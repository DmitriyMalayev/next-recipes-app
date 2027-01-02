import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { Suspense } from "react";
import { getRecipeBySpoonacularId } from "@/lib/recipes";
import {
  emptySpoonacularRecipeText,
  fetchSpoonacularRecipe,
  recipeTextFromBody,
  spoonacularImageUrl,
  type SpoonacularRecipeText,
} from "@/lib/spoonacular-recipe";
import RecipeDetailsView from "../../recipe-details-view";

type PreviewSearchParams = {
  title?: string | string[];
  image?: string | string[];
  sourceName?: string | string[];
  sourceUrl?: string | string[];
};

export async function generateMetadata({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<PreviewSearchParams>;
}): Promise<Metadata> {
  const { id } = await params;
  const recipeId = parseRecipeId(id);
  if (recipeId == null) {
    return { title: "Page not found" };
  }
  const saved = getRecipeBySpoonacularId(recipeId);
  if (saved) {
    return { title: saved.title };
  }
  const query = await searchParams;
  const title = firstParam(query.title)?.trim();
  return {
    title: title || "Recipe preview",
    description: "Preview a Spoonacular recipe without saving it.",
  };
}

export default function RecipePreviewPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<PreviewSearchParams>;
}) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RecipePreview params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function RecipePreview({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<PreviewSearchParams>;
}) {
  const { id } = await params;
  const recipeId = parseRecipeId(id);
  if (recipeId == null) {
    notFound();
  }

  const saved = getRecipeBySpoonacularId(recipeId);
  if (saved) {
    redirect(`/recipes/${saved.slug}`);
  }

  const query = await searchParams;
  let title = firstParam(query.title)?.trim() ?? "";
  let image = spoonacularImageUrl(firstParam(query.image) ?? null);
  let sourceName = firstParam(query.sourceName)?.trim() || "Spoonacular";
  let sourceUrl = httpSourceUrl(firstParam(query.sourceUrl) ?? null);
  let text: SpoonacularRecipeText | null = null;
  let detailsError = false;

  try {
    const loaded = await fetchSpoonacularRecipe(recipeId);
    if (loaded == null) {
      text = emptySpoonacularRecipeText;
      detailsError = title.length === 0;
    } else if (loaded.kind === "cached") {
      text = loaded.text;
      sourceName = loaded.text.sourceName || sourceName;
      sourceUrl = loaded.text.sourceUrl ?? sourceUrl;
    } else {
      const body = await loaded.response.json();
      const preview = previewHeaderFromBody(body);
      title = preview.title || title;
      image = preview.image ?? image;
      text = recipeTextFromBody(recipeId, body);
      sourceName = text.sourceName || sourceName;
      sourceUrl = text.sourceUrl ?? sourceUrl;
    }
  } catch (error) {
    if (error instanceof TypeError || error instanceof SyntaxError) {
      console.error(error);
      detailsError = true;
    } else {
      throw error;
    }
  }

  if (!title) {
    notFound();
  }

  return (
    <RecipeDetailsView
      title={title}
      image={image}
      bylineName={sourceName}
      sourceUrl={sourceUrl}
      text={text}
      detailsError={detailsError}
      shareUrl={`/recipes/preview/${recipeId}`}
    />
  );
}

function parseRecipeId(value: string) {
  if (!/^\d+$/.test(value)) {
    return null;
  }
  const id = Number(value);
  if (!Number.isInteger(id) || id <= 0) {
    return null;
  }
  return id;
}

function firstParam(value: string | string[] | undefined) {
  if (Array.isArray(value)) {
    return value[0];
  }
  return value;
}

function httpSourceUrl(value: string | null) {
  if (!value) {
    return null;
  }
  if (value.startsWith("https://") || value.startsWith("http://")) {
    return value;
  }
  return null;
}

function previewHeaderFromBody(body: unknown) {
  const record = body && typeof body === "object" ? body : null;
  const titleValue =
    record && "title" in record && typeof record.title === "string"
      ? record.title.trim()
      : "";
  const imageValue =
    record && "image" in record && typeof record.image === "string"
      ? record.image
      : null;
  return {
    title: titleValue,
    image: spoonacularImageUrl(imageValue),
  };
}
