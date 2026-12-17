import type { Metadata } from "next";

import MealSearchForm from "@/app/meals/search/meal-search-form";

export const metadata: Metadata = {
  title: "Find a recipe",
  description: "Search for a recipe and save it.",
};

export default function FindRecipePage() {
  return <MealSearchForm />;
}
