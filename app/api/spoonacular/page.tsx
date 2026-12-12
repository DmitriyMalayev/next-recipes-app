"use client";

import { useState } from "react";

type RecipeHit = {
  id: number;
  title: string;
  image?: string;
};

export default function SpoonacularSearchPage() {
  const [q, setQ] = useState("pasta");
  const [diet, setDiet] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [maxReadyTime, setMaxReadyTime] = useState("");
  const [recipes, setRecipes] = useState<RecipeHit[]>([]);
  const [message, setMessage] = useState<string | null>(null);
}
