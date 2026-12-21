import type { Metadata } from "next";
import RecipeCreateForm from "./recipe-create-form";

export const metadata: Metadata = {
  title: "Add a Recipe",
  description: "Share a dish you love. Add the ingredients, the steps, and a photo.",
};

export default function CreateRecipePage() {
  return <RecipeCreateForm />;
}
