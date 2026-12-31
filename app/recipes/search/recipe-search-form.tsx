"use client";

import Link from "next/link";
import { useState } from "react";

type RecipeHit = {
  id: number;
  title: string;
  image?: string;
  sourceName?: string;
  sourceUrl?: string | null;
};

const labelClassName = "block text-sm font-semibold text-[#cfa69b]";
const fieldClassName =
  "mt-2 w-full rounded-lg border border-[#4a3b32] bg-[#1c1614] px-4 py-3 text-base text-[#ddd6cb] outline-none transition placeholder:text-[#8d746b] focus:border-[#ffc905] focus:ring-2 focus:ring-[#ffc905]/30";

const SEARCH_FALLBACK = "The search could not be completed. Try again.";
const SAVE_FALLBACK = "The recipe could not be saved. Try again.";

const SEARCH_MESSAGES: Record<string, string> = {
  "Missing query": "Enter a search word.",
  "Missing API key": "Search is unavailable right now. Try again later.",
  "Spoonacular request failed": "Spoonacular could not be reached. Try again.",
};

const SAVE_MESSAGES: Record<string, string> = {
  "Missing recipe": "This recipe is missing details needed to save it.",
  "Recipe has no title": "This recipe has no title that can be saved.",
  "Could not save the recipe": SAVE_FALLBACK,
};

async function readFailureMessage(
  response: Response,
  messages: Record<string, string>,
  fallback: string,
) {
  try {
    const data = (await response.json()) as { message?: unknown };
    if (typeof data.message === "string" && messages[data.message]) {
      return messages[data.message];
    }
  } catch {
    return fallback;
  }
  return fallback;
}

export default function RecipeSearchForm({
  className = "w-full",
}: {
  className?: string;
}) {
  const [q, setQ] = useState("");
  const [diet, setDiet] = useState("");
  const [cuisine, setCuisine] = useState("");
  const [maxReadyTime, setMaxReadyTime] = useState("");
  const [recipes, setRecipes] = useState<RecipeHit[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [savedSlug, setSavedSlug] = useState<string | null>(null);
  const [hasSearched, setHasSearched] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [savingId, setSavingId] = useState<number | null>(null);

  async function handleSearchClick() {
    setMessage(null);
    setSavedSlug(null);
    setRecipes([]);
    setHasSearched(false);
    setIsSearching(true);
    const query = q.trim();
    const params = new URLSearchParams({ q: query });
    if (diet) params.set("diet", diet);
    if (cuisine) params.set("cuisine", cuisine);
    if (maxReadyTime) params.set("maxReadyTime", maxReadyTime);
    try {
      const response = await fetch("/api/spoonacular/search?" + params);
      if (!response.ok) {
        setRecipes([]);
        setMessage(
          await readFailureMessage(response, SEARCH_MESSAGES, SEARCH_FALLBACK),
        );
        return;
      }
      const data = await response.json();
      setRecipes(Array.isArray(data.results) ? data.results : []);
      setHasSearched(true);
    } catch {
      setRecipes([]);
      setMessage(SEARCH_FALLBACK);
    } finally {
      setIsSearching(false);
    }
  }

  async function handleSaveClick(recipe: RecipeHit) {
    if (savingId !== recipe.id) return;
    setMessage(null);
    setSavingId(recipe.id);

    try {
      const response = await fetch("/api/spoonacular/save", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          id: recipe.id,
          title: recipe.title,
          image: recipe.image ?? "",
          sourceName: recipe.sourceName ?? "Spoonacular",
          sourceUrl: recipe.sourceUrl ?? null,
        }),
      });
      if (!response.ok) {
        setMessage(
          await readFailureMessage(response, SAVE_MESSAGES, SAVE_FALLBACK),
        );
        return;
      }
      const data = await response.json();
      setSavedSlug(typeof data.slug === "string" ? data.slug : null);
    } catch {
      setMessage(SAVE_FALLBACK);
    } finally {
      setSavingId(null);
    }
  }

  return (
    <div className={className}>
      <form
        className="flex w-full flex-wrap items-end gap-3 rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] p-4 text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]"
        onSubmit={(event) => {
          event.preventDefault();
          void handleSearchClick();
        }}
      >
        <div className="min-w-48 flex-1">
          <label htmlFor="search" className={labelClassName}>
            Search
          </label>
          <input
            id="search"
            value={q}
            type="text"
            className={fieldClassName}
            onChange={(event) => setQ(event.target.value)}
          />
        </div>
        <div className="min-w-36 flex-1">
          <label htmlFor="diet" className={labelClassName}>
            Diet
          </label>
          <select
            id="diet"
            value={diet}
            className={fieldClassName}
            onChange={(event) => setDiet(event.target.value)}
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
        </div>
        <div className="min-w-36 flex-1">
          <label htmlFor="cuisine" className={labelClassName}>
            Cuisine
          </label>
          <select
            id="cuisine"
            value={cuisine}
            className={fieldClassName}
            onChange={(event) => setCuisine(event.target.value)}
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
        </div>
        <div className="w-32 shrink-0">
          <label htmlFor="maxReadyTime" className={labelClassName}>
            Max minutes
          </label>
          <input
            id="maxReadyTime"
            value={maxReadyTime}
            type="number"
            className={fieldClassName}
            onChange={(event) => setMaxReadyTime(event.target.value)}
          />
        </div>
        <div className="shrink-0">
          <button
            type="submit"
            className="rounded-full bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-6 py-3 font-bold text-white transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_16px_rgba(242,100,18,0.55)] disabled:opacity-50"
            disabled={q.trim().length === 0 || isSearching}
          >
            {isSearching ? "Searching..." : "Search"}
          </button>
        </div>
      </form>
      {message ? (
        <p
          role="status"
          className="mt-6 w-full rounded-lg border border-[#f9572a]/40 bg-[#f9572a]/10 px-4 py-3 text-sm text-[#ffb4a2]"
        >
          {message}
        </p>
      ) : null}
      {savedSlug ? (
        <p role="status" className="mt-6 w-full text-center">
          <Link
            href={`/recipes/${savedSlug}`}
            className="font-semibold text-[#ffc905] underline"
          >
            Saved as /recipes/{savedSlug}
          </Link>
        </p>
      ) : null}
      {recipes.length > 0 ? (
        <ul className="mt-8 grid w-full list-none grid-cols-1 gap-4 p-0 md:grid-cols-2">
          {recipes.map((recipe) => (
            <li
              key={recipe.id}
              className="flex items-center gap-4 rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] p-4 text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]"
            >
              {recipe.image ? (
                <img
                  src={recipe.image}
                  alt="recipe image"
                  width={120}
                  height={120}
                  className="h-30 w-30 shrink-0 rounded object-cover"
                />
              ) : null}
              <div className="min-w-0 flex-1">
                <p className="m-0 font-display text-xl leading-7 font-bold text-white">
                  {recipe.title}
                </p>
                <button
                  type="button"
                  className="mt-3 rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] transition hover:bg-[#fd4715] hover:text-white focus-visible:text-white"
                  onClick={() => void handleSaveClick(recipe)}
                >
                  {savingId === recipe.id ? "Saving..." : "Save"}
                </button>
              </div>
            </li>
          ))}
        </ul>
      ) : hasSearched && !message ? (
        <p
          role="status"
          className="mt-8 w-full rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] px-6 py-8 text-center text-[1.05rem] leading-relaxed text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]"
        >
          No recipes matched that search. Try a different word, diet, cuisine,
          or time.
        </p>
      ) : null}
    </div>
  );
}
