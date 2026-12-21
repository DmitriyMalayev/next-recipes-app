import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getRecipes, Recipe } from "@/lib/recipes";
import { getSpoonacularRecipeText } from "@/lib/spoonacular-recipe";

export const metadata: Metadata = {
  title: "Recipes",
  description: "Choose your favorite recipe and cook it yourself.",
};

const cardSummaryClassName = "m-0 line-clamp-3 h-18 leading-6";

async function CardDescription({ recipe }: { recipe: Recipe }) {
  if (recipe.spoonacular_id == null) {
    return <CardSummary summary={recipe.summary} />;
  }

  const text = await getSpoonacularRecipeText(recipe.spoonacular_id);
  return <CardSummary summary={text.summary} />;
}

function CardSummary({ summary }: { summary: string }) {
  return (
    <div className="px-4 pt-4">
      <p className={cardSummaryClassName}>{summary}</p>
    </div>
  );
}

function RecipeCard({ recipe }: { recipe: Recipe }) {
  return (
    <article className="flex h-full w-full flex-col overflow-hidden rounded bg-linear-to-r from-[#2c1e19] to-[#25200f] text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]">
      <header>
        <div className="relative aspect-video">
          <Image
            src={recipe.image}
            alt={recipe.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        </div>
        <div className="px-4 pt-2">
          <div className="h-16">
            <h2 className="m-0 line-clamp-2 font-display text-2xl leading-8 font-bold text-white">
              {recipe.title}
            </h2>
          </div>
          <p className="m-0 text-xs text-[#cfa69b] italic">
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
        </div>
      </header>
      <div className="flex flex-1 flex-col">
        <Suspense fallback={<CardSummary summary="" />}>
          <CardDescription recipe={recipe} />
        </Suspense>
        <div className="mt-auto p-4 text-right">
          <Link
            href={`/recipes/${recipe.slug}`}
            className="inline-block rounded-lg bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-4 py-2 font-bold text-white no-underline transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_12px_rgba(242,100,18,0.8)]"
          >
            View Recipe
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function RecipesPage() {
  const recipes = getRecipes();

  return (
    <main className="mx-auto w-full max-w-6xl px-6 pb-20">
      <header className="mx-auto max-w-3xl pt-16 pb-12 text-center">
        <h1 className="mb-4 font-display text-4xl leading-tight font-bold text-white">
          Delicious recipes, created{" "}
          <span className="text-[#ffc905]">by you</span>
        </h1>
        <p className="mb-6 text-[1.15rem] leading-[1.6] text-[#ddd6cb]">
          Choose your favorite recipe and cook it yourself. It is easy and fun!
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/recipes/create"
            className="inline-block rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] no-underline transition hover:bg-[#fd4715] hover:text-white focus-visible:text-white"
          >
            Add a Recipe
          </Link>
          <Link
            href="/recipes/search"
            className="inline-block rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] no-underline transition hover:bg-[#fd4715] hover:text-white focus-visible:text-white"
          >
            Find a recipe
          </Link>
        </div>
      </header>
      {recipes.length === 0 ? (
        <div className="mx-auto max-w-2xl rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] px-6 py-10 text-center text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]">
          <h2 className="mb-3 font-display text-2xl font-bold text-white">
            No recipes yet
          </h2>
          <p className="m-0 text-[1.05rem] leading-relaxed">
            Add a recipe of your own, or find one and save it here.
          </p>
        </div>
      ) : (
        <ul className="m-0 grid list-none grid-cols-1 gap-8 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => (
            <li key={recipe.slug} className="flex">
              <RecipeCard recipe={recipe} />
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
