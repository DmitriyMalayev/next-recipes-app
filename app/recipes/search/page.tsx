import type { Metadata } from "next";

import RecipeSearchForm from "@/app/recipes/search/recipe-search-form";
import { getSavedRecipeIdentifiers } from "@/lib/recipes";

export const metadata: Metadata = {
  title: "Find a recipe",
  description: "Search for a recipe and save it.",
};

export default function FindRecipePage() {
  const savedRecipeIdentifiers = getSavedRecipeIdentifiers();
  return (
    <main className="mx-auto w-full max-w-6xl px-6 pb-20">
      <header className="mx-auto max-w-2xl pt-12 pb-8 text-center">
        <h1 className="mb-3 font-display text-4xl leading-tight font-bold text-white">
          Find a recipe
        </h1>
        <p className="m-0 text-[1.05rem] leading-relaxed text-[#ddd6cb]">
          Search Spoonacular, then save a recipe.
        </p>
      </header>
      <RecipeSearchForm savedRecipeIdentifiers={savedRecipeIdentifiers} />
    </main>
  );
}
