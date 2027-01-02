import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import {
  getRecipes,
  Recipe,
  getRecipeCount,
  getSavedRecipeIdentifiers,
} from "@/lib/recipes";
import { getSpoonacularRecipeText } from "@/lib/spoonacular-recipe";
import PageSelector from "./page-selector";
import { countTotalPages, parsePage, parsePerPage } from "./pagination";
import RecipeSearchForm from "./search/recipe-search-form";

export const metadata: Metadata = {
  title: "Recipes",
  description: "Choose your favorite recipe and cook it yourself.",
};

const cardSummaryClassName = "m-0 line-clamp-3 h-18 leading-6";
const cardActionClassName =
  "inline-flex w-full items-center justify-center whitespace-nowrap rounded-lg px-2 py-2 text-sm font-bold no-underline transition sm:px-4 sm:text-base disabled:opacity-50";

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
        <div className="mt-auto grid grid-cols-2 items-stretch gap-3 p-4">
          <button
            type="button"
            className={`${cardActionClassName} bg-[#f9572a] text-[#ffc905]`}
            disabled
          >
            Already Saved
          </button>
          <Link
            href={`/recipes/${recipe.slug}`}
            className={`${cardActionClassName} bg-linear-to-r from-[#f9572a] to-[#ff9b05] text-white hover:from-[#fd4715] hover:to-[#f9b241]`}
          >
            View Recipe
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function RecipesPage({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string | string[];
    perPage?: string | string[];
  }>;
}) {
  const savedRecipeIdentifiers = getSavedRecipeIdentifiers();  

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
        </div>
      </header>

      <RecipeSearchForm savedRecipeIdentifiers={savedRecipeIdentifiers}>
        <Suspense fallback={<p>Loading recipes...</p>}>
          <RecipeList searchParams={searchParams} />
        </Suspense>
      </RecipeSearchForm>
    </main>
  );
}

async function RecipeList({
  searchParams,
}: {
  searchParams: Promise<{
    page?: string | string[];
    perPage?: string | string[];
  }>;
}) {
  const { page, perPage } = await searchParams;
  const recipeCount = getRecipeCount();
  const currentPerPage = parsePerPage(perPage);
  const totalPages = countTotalPages(recipeCount, currentPerPage);
  const currentPage = parsePage(page, totalPages);
  const offSet = (currentPage - 1) * currentPerPage;
  const recipes = getRecipes(currentPerPage, offSet);

  return (
    <>
      <ul className="m-0 grid list-none grid-cols-1 gap-8 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {recipes.length === 0 ? (
          <li className="flex">
            <p>No recipes found</p>
          </li>
        ) : (
          recipes.map((recipe) => (
            <li key={recipe.slug} className="flex">
              <RecipeCard recipe={recipe} />
            </li>
          ))
        )}
      </ul>
      <nav
        aria-label="Recipe pages"
        className="mt-12 border-t border-[#3a2c26] pt-8"
      >
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-3">
          {currentPage <= 1 ? (
            <span
              aria-disabled="true"
              aria-label="Previous page"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3a2c26] bg-[#241c19] text-xl leading-none text-[#6f625b]"
            >
              ‹
            </span>
          ) : (
            <Link
              href={`/recipes?page=${Math.max(1, currentPage - 1)}&perPage=${currentPerPage}`}
              aria-label="Previous page"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#4a3b32] bg-[#1c1614] text-xl leading-none text-[#ddd6cb] no-underline transition hover:border-[#ff9b05] hover:bg-[#ff9b05]/10 hover:text-[#ffc905]"
            >
              ‹
            </Link>
          )}
          <div className="flex flex-wrap items-center justify-center gap-2">
            {Array.from({ length: totalPages }, (_, index) => {
              const pageNumber = index + 1;
              const isCurrent = pageNumber === currentPage;
              return (
                <Link
                  key={pageNumber}
                  href={`/recipes?page=${pageNumber}&perPage=${currentPerPage}`}
                  aria-current={isCurrent ? "page" : undefined}
                  className={
                    isCurrent
                      ? "inline-flex h-10 min-w-10 items-center justify-center rounded-full bg-[#ff9b05] px-3 text-sm font-bold tracking-wide text-[#1c1614] no-underline"
                      : "inline-flex h-10 min-w-10 items-center justify-center rounded-full border border-[#4a3b32] bg-[#1c1614] px-3 text-sm font-semibold tracking-wide text-[#b7aaa0] no-underline transition hover:border-[#ff9b05] hover:bg-[#ff9b05]/10 hover:text-[#ffc905]"
                  }
                >
                  {pageNumber}
                </Link>
              );
            })}
          </div>
          {currentPage >= totalPages ? (
            <span
              aria-disabled="true"
              aria-label="Next page"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#3a2c26] bg-[#241c19] text-xl leading-none text-[#6f625b]"
            >
              ›
            </span>
          ) : (
            <Link
              href={`/recipes?page=${Math.min(totalPages, currentPage + 1)}&perPage=${currentPerPage}`}
              aria-label="Next page"
              className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[#4a3b32] bg-[#1c1614] text-xl leading-none text-[#ddd6cb] no-underline transition hover:border-[#ff9b05] hover:bg-[#ff9b05]/10 hover:text-[#ffc905]"
            >
              ›
            </Link>
          )}
          <div className="ml-1 sm:ml-3">
            <PageSelector currentPerPage={currentPerPage} />
          </div>
        </div>
      </nav>
    </>
  );
}
