"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type ReactNode } from "react";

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
  className = "mb-8 w-full",
  children,
}: {
  className?: string;
  children?: ReactNode;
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
  const [savedSlugs, setSavedSlugs] = useState<Record<number, string>>({});
  const router = useRouter();
  const showingSearch =
    isSearching || hasSearched || recipes.length > 0 || Boolean(message);

  async function handleSearchClick() {
    const query = q.trim();
    if (query.length === 0 || isSearching || savingId !== null) {
      return;
    }
    setMessage(null);
    setSavedSlug(null);
    setRecipes([]);
    setHasSearched(false);
    setIsSearching(true);
    const params = new URLSearchParams({ q: query });
    if (diet) params.set("diet", diet.trim());
    if (cuisine) params.set("cuisine", cuisine.trim());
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
    if (savingId !== null || isSearching) return null;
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
        return null;
      }
      const data = await response.json();
      const slug = typeof data.slug === "string" ? data.slug : null;
      setMessage(null);
      setSavedSlug(slug);
      if (slug) {
        setSavedSlugs((current) => ({ ...current, [recipe.id]: slug }));
      }
      router.refresh();
      return slug;
    } catch {
      setMessage(SAVE_FALLBACK);
      return null;
    } finally {
      setSavingId(null);
    }
  }

  async function handleViewClick(recipe: RecipeHit) {
    const existingSlug = savedSlugs[recipe.id];
    if (existingSlug) {
      router.push(`/recipes/${existingSlug}`);
      return;
    }
    const slug = await handleSaveClick(recipe);
    if (slug) {
      router.push(`/recipes/${slug}`);
    }
  }

  function handleShowAllRecipes() {
    setRecipes([]);
    setHasSearched(false);
    setMessage(null);
    setSavedSlug(null);
  }

  return (
    <div className={className}>
      <form
        aria-label="Search recipes"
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
            onChange={(event) => {
              const value = event.target.value;
              if (value === "" || /^\d+$/.test(value)) {
                setMaxReadyTime(value);
              }
            }}
          />
        </div>
        <div className="shrink-0">
          <button
            type="submit"
            className="rounded-full bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-6 py-3 font-bold text-white transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_16px_rgba(242,100,18,0.55)] disabled:opacity-50"
            disabled={q.trim().length === 0 || isSearching || savingId !== null}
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
      {isSearching ? (
        <p
          role="status"
          className="mt-8 w-full rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] px-6 py-8 text-center text-[1.05rem] leading-relaxed text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]"
        >
          Searching Spoonacular...
        </p>
      ) : recipes.length > 0 ? (
        <ul className="mt-8 grid w-full list-none grid-cols-1 gap-8 p-0 sm:grid-cols-2 lg:grid-cols-3">
          {recipes.map((recipe) => {
            const savedSlugForRecipe = savedSlugs[recipe.id];
            return (
              <li key={recipe.id} className="flex">
                <article className="flex h-full w-full flex-col overflow-hidden rounded bg-linear-to-r from-[#2c1e19] to-[#25200f] text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]">
                  <header>
                    <div className="relative aspect-video">
                      {recipe.image ? (
                        <Image
                          src={recipe.image}
                          alt={recipe.title}
                          fill
                          sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                          className="object-cover"
                        />
                      ) : null}
                    </div>
                    <div className="px-4 pt-2">
                      <div className="h-16">
                        <h2 className="m-0 line-clamp-2 font-display text-2xl leading-8 font-bold text-white">
                          {recipe.title}
                        </h2>
                      </div>
                      <p className="m-0 text-xs text-[#cfa69b] italic">
                        by {recipe.sourceName || "Spoonacular"}
                      </p>
                    </div>
                  </header>
                  <div className="mt-auto flex flex-wrap items-center justify-end gap-3 p-4">
                    <button
                      type="button"
                      className="rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] transition hover:bg-[#fd4715] hover:text-white focus-visible:text-white disabled:opacity-50"
                      disabled={savingId !== null}
                      onClick={() => void handleSaveClick(recipe)}
                    >
                      {savingId === recipe.id
                        ? "Saving..."
                        : savedSlugForRecipe
                          ? "Saved"
                          : "Save"}
                    </button>
                    {savedSlugForRecipe ? (
                      <Link
                        href={`/recipes/${savedSlugForRecipe}`}
                        className="inline-block rounded-lg bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-4 py-2 font-bold text-white no-underline transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_12px_rgba(242,100,18,0.8)]"
                      >
                        View Recipe
                      </Link>
                    ) : (
                      <button
                        type="button"
                        className="inline-block rounded-lg bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-4 py-2 font-bold text-white transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_12px_rgba(242,100,18,0.8)] disabled:opacity-50"
                        disabled={savingId !== null}
                        onClick={() => void handleViewClick(recipe)}
                      >
                        {savingId === recipe.id ? "Saving..." : "View Recipe"}
                      </button>
                    )}
                  </div>
                </article>
              </li>
            );
          })}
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
      {showingSearch && children ? (
        <p className="mt-8 w-full text-center">
          <button
            type="button"
            className="font-semibold text-[#ffc905] underline"
            onClick={handleShowAllRecipes}
          >
            Show all recipes
          </button>
        </p>
      ) : null}
      {showingSearch ? null : <div className="mt-8">{children}</div>}
    </div>
  );
}
