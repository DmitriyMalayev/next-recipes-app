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
  const [minReadyTime, setMinReadyTime] = useState("");
  const [maxReadyTime, setMaxReadyTime] = useState("");
  const [recipes, setRecipes] = useState<RecipeHit[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);

  async function handleSearchClick() {
    setMessage(null);
    setSavedSlug(null);
    const params = new URLSearchParams({ q });
    if (diet) params.set("diet", diet);
    if (cuisine) params.set("cuisine", cuisine);
    if (minReadyTime) params.set("minReadyTime", minReadyTime);
    if (maxReadyTime) params.set("maxReadyTime", maxReadyTime);
    const response = await fetch("/api/spoonacular/search?" + params);
    if (!response.ok) {
      setMessage("Response Failed");
      return;
    }
    const data = await response.json();
    setRecipes(Array.isArray(data.results) ? data.results : []);
  }

  async function handleSaveClick(id: number) {
    setMessage(null);
    const response = await fetch("/api/spoonacular/save", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ id }),
    });
    if (!response.ok) {
      setMessage("save failed");
      return;
    }
    const data = await response.json();
    setSavedSlug(typeof data.slug === "string" ? data.slug : null);
  }
  return (
    <main>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          void handleSearchClick();
        }}
      >
        <label htmlFor="search">
          Search{" "}
          <input
            id="search"
            value={q}
            type="text"
            onChange={(event) => setQ(event.target.value)}
          />
        </label>
        <label htmlFor="diet">
          Diet{" "}
          <select
            id="diet"
            value={diet}
            onChange={(e) => setDiet(e.target.value)}
          >
            <option value="">Any</option>
            <option value="gluten free">gluten free</option>
            <option value="ketogenic">ketogenic</option>
            <option value="vegetarian">vegetarian</option>
            <option value="lacto-vegetarian">lacto-vegetarian</option>
            <option value="ovo-vegetarian">ovo-vegetarian</option>
            <option value="vegan">vegan</option>
            <option value="pescetarian">pescetarian</option>
            <option value="paleo">paleo</option>
            <option value="primal">primal</option>
            <option value="whole30">whole30</option>
          </select>
        </label>
        <br />
        <label htmlFor="cuisine">
          Cuisine{" "}
          <select
            id="cuisine"
            value={cuisine}
            onChange={(e) => setCuisine(e.target.value)}
          >
            <option value="">Any</option>
            <option value="african">african</option>
            <option value="american">american</option>
            <option value="british">british</option>
            <option value="cajun">cajun</option>
            <option value="caribbean">caribbean</option>
            <option value="chinese">chinese</option>
            <option value="eastern european">eastern european</option>
            <option value="european">european</option>
            <option value="french">french</option>
            <option value="german">german</option>
          </select>
        </label>
        <label htmlFor="minReadyTime">
          Min minutes{" "}
          <input
            id="minReadyTime"
            value={minReadyTime}
            type="number"
            onChange={(e) => setMinReadyTime(e.target.value)}
          />
        </label>
        <label htmlFor="maxReadyTime">
          Max minutes{" "}
          <input
            id="maxReadyTime"
            value={maxReadyTime}
            type="number"
            onChange={(e) => setMaxReadyTime(e.target.value)}
          />
        </label>

        <button type="submit">Submit</button>
      </form>
      {message ? <p role="status">{message}</p> : null}
      {savedSlug ? <p role="status">Saved as /meals/{savedSlug}</p> : null}
      <ul>
        {recipes.map((recipe) => (
          <li key={recipe.id}>
            {recipe.image ? (
              <img
                src={recipe.image}
                alt="recipe image"
                width={120}
                height={120}
              />
            ) : null}
            <p>{recipe.title}</p>
            <button
              type="button"
              onClick={() => void handleSaveClick(recipe.id)}
            >
              Save
            </button>
          </li>
        ))}
      </ul>
    </main>
  );
}
