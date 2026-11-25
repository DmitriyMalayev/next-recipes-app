import type { Metadata } from "next";
import MealCreateForm from "./meal-create-form";

export const metadata: Metadata = {
  title: "Create Meal",
  description: "Create a new meal",
};

export default function CreateMealPage() {
  return <MealCreateForm />;
}
