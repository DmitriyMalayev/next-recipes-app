import type { Metadata } from "next";

import RecipeSearchForm from "@/app/recipes/search/recipe-search-form";

export const metadata: Metadata = {
  title: "Find a recipe",
  description: "Search for a recipe and save it.",
};

export default function FindRecipePage() {
  return <RecipeSearchForm />;
}
