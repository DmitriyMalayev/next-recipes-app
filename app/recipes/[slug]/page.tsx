import type { Metadata } from "next";
import { Suspense } from "react";
import { getRecipeMetadata, requireRecipe, type Recipe } from "@/lib/recipes";
import {
  emptySpoonacularRecipeText,
  fetchSpoonacularRecipe,
  recipeTextFromBody,
} from "@/lib/spoonacular-recipe";
import RecipeDetailsView, {
  type RecipeDetailsText,
} from "../recipe-details-view";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  return getRecipeMetadata(slug);
}

export default function RecipeDetailsPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <RecipeDetails params={params} />
    </Suspense>
  );
}

function listItems(value: string, splitOnNewlines: boolean): string[] {
  const trimmed = value.trim();
  if (!trimmed) {
    return [];
  }
  const parts =
    splitOnNewlines && trimmed.includes("\n")
      ? trimmed.split(/\r?\n/)
      : trimmed.split(",");
  return parts
    .map((part) => part.trim().replace(/^[-*•]\s+/, ""))
    .filter((part) => part.length > 0);
}

function localRecipeText(recipe: Recipe): RecipeDetailsText {
  return {
    summary: recipe.summary,
    ingredients: listItems(recipe.ingredients, true),
    instructions: recipe.instructions,
    tags: listItems(recipe.tags, false),
  };
}

async function RecipeDetails({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const recipe = requireRecipe(slug);
  let text: RecipeDetailsText | null = null;
  let detailsError = false;

  if (recipe.spoonacular_id == null) {
    text = localRecipeText(recipe);
  } else {
    try {
      const loaded = await fetchSpoonacularRecipe(recipe.spoonacular_id);
      if (loaded == null) {
        text = emptySpoonacularRecipeText;
      } else if (loaded.kind === "cached") {
        text = loaded.text;
      } else {
        text = recipeTextFromBody(
          recipe.spoonacular_id,
          await loaded.response.json(),
        );
      }
    } catch (error) {
      if (error instanceof TypeError || error instanceof SyntaxError) {
        console.error(error);
        detailsError = true;
      } else {
        throw error;
      }
    }
  }

  return (
    <RecipeDetailsView
      title={recipe.title}
      image={recipe.image}
      bylineName={recipe.source_name || recipe.creator}
      sourceUrl={recipe.source_url ?? null}
      creatorEmail={recipe.spoonacular_id == null ? recipe.creator_email : null}
      text={text}
      detailsError={detailsError}
      shareUrl={`/recipes/${recipe.slug}`}
    />
  );
}
