import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { getRecipeMetadata, requireRecipe, type Recipe } from "@/lib/recipes";
import {
  emptySpoonacularRecipeText,
  fetchSpoonacularRecipe,
  recipeTextFromBody,
} from "@/lib/spoonacular-recipe";
import ShareRecipeModal from "../share/share-recipe-modal";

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

type RecipeText = {
  summary: string;
  ingredients: string[];
  instructions: string;
  tags: string[];
};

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

function localRecipeText(recipe: Recipe): RecipeText {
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
  let text: RecipeText | null = null;
  let detailsError = false;

  if (recipe.spoonacular_id == null) {
    /*
      This means the user has added the recipe manually.
    */
    text = localRecipeText(recipe);
  } else {
    try {
      /*
        This row is a Spoonacular recipe. It may have been saved from search
        or inserted by the seed script.
      */
      const loaded = await fetchSpoonacularRecipe(recipe.spoonacular_id);
      if (loaded == null) {
        /*
          A missing API key or a failed Spoonacular response returns null.
          This is not a cache hit.
        */
        text = emptySpoonacularRecipeText;
      } else if (loaded.kind === "cached") {
        /*
          This means the recipe is cached.
        */
        text = loaded.text;
      } else {
        /*
          This means the recipe is not cached.
        */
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
  const ingredients = text?.ingredients ?? [];
  const tags = text?.tags ?? [];

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-10 pb-20">
      <article className="rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] text-[#ddd6cb]">
        <div className="relative aspect-video w-full overflow-hidden rounded-lg shadow-[0_0_0.5rem_rgba(0,0,0,0.5)]">
          <Image
            src={recipe.image}
            alt={recipe.title}
            fill
            sizes="(max-width: 768px) 100vw, 768px"
            className="h-full w-full object-cover object-center"
            priority
          />
        </div>
        <div className="flex flex-col gap-5 px-6 py-6">
          <header>
            <h1 className="m-0 font-display text-4xl font-bold text-white">
              {recipe.title}
            </h1>
            <p className="mt-1 text-sm text-[#cfa69b] italic">
              by{" "}
              {recipe.source_url ? (
                <a
                  href={recipe.source_url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-[#cfa69b] hover:text-[#ffc905]"
                >
                  {recipe.source_name || recipe.creator}
                </a>
              ) : (
                recipe.creator
              )}
            </p>

            {recipe.spoonacular_id == null ? (
              <p className="m-0 mt-1 text-sm">
                <a
                  href={`mailto:${recipe.creator_email}`}
                  className="text-[#ffc905] no-underline hover:text-[#f9572a]"
                >
                  {recipe.creator_email}
                </a>
              </p>
            ) : null}
          </header>

          {detailsError ? (
            <p className="m-0">
              The recipe details could not be loaded. Open this page again to
              try once more.
            </p>
          ) : null}
          {text?.summary ? <p className="m-0">{text.summary}</p> : null}
          {ingredients.length > 0 ? (
            <section>
              <h2 className="m-0 font-display text-2xl font-bold text-white">
                Ingredients
              </h2>
              <ul className="m-0 mt-2 list-disc space-y-1 pl-5">
                {ingredients.map((ingredient, index) => (
                  <li key={`${ingredient}-${index}`}>{ingredient}</li>
                ))}
              </ul>
            </section>
          ) : null}
          {text?.instructions ? (
            <section>
              <h2 className="m-0 font-display text-2xl font-bold text-white">
                Instructions
              </h2>
              <p className="m-0 mt-2 whitespace-pre-line">
                {text.instructions}
              </p>
            </section>
          ) : null}
          {tags.length > 0 ? (
            <section>
              <h2 className="m-0 font-display text-2xl font-bold text-white">
                Tags
              </h2>
              <ul className="m-0 mt-2 flex list-none flex-wrap gap-2 p-0">
                {tags.map((tag, index) => (
                  <li
                    key={`${tag}-${index}`}
                    className="inline-flex h-8 items-center rounded-full bg-[#1c1614] px-3 text-sm text-[#cfa69b]"
                  >
                    {tag}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}
        </div>
      </article>
      <div className="mt-8 flex w-full items-center justify-between border-t border-white/10 px-6 pt-6">
        <Link
          href="/recipes"
          className="inline-flex items-center gap-2 rounded-lg border border-[#ff9b05] bg-transparent px-4 py-2 font-bold text-[#ff9b05] no-underline transition hover:bg-[#ff9b05]/15"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
            className="size-4"
          >
            <path d="m12 19-7-7 7-7" />
            <path d="M19 12H5" />
          </svg>
          Back to Recipes
        </Link>
        <ShareRecipeModal
          url={`/recipes/${recipe.slug}`}
          title={recipe.title}
        />
      </div>
    </main>
  );
}
