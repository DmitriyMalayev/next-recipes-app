import Image from "next/image";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";

import { getMeals, Meal } from "@/lib/meals";
import { getSpoonacularRecipeText } from "@/lib/spoonacular-recipe";

export const metadata: Metadata = {
  title: "Meals",
  description: "Choose your favorite recipe and cook it yourself.",
};

const cardSummaryClassName = "m-0 line-clamp-3 h-18 leading-6";

async function CardDescription({ meal }: { meal: Meal }) {
  if (meal.spoonacular_id == null) {
    return <CardSummary summary={meal.summary} />;
  }

  const text = await getSpoonacularRecipeText(meal.spoonacular_id);
  return <CardSummary summary={text.summary} />;
}

function CardSummary({ summary }: { summary: string }) {
  return (
    <div className="px-4 pt-4">
      <p className={cardSummaryClassName}>{summary}</p>
    </div>
  );
}

function MealCard({ meal }: { meal: Meal }) {
  return (
    <article className="flex h-full w-full flex-col overflow-hidden rounded bg-linear-to-r from-[#2c1e19] to-[#25200f] text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)]">
      <header>
        <div className="relative aspect-video">
          <Image
            src={meal.image}
            alt={meal.title}
            fill
            sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
            className="object-cover"
          />
        </div>
        <div className="px-4 pt-2">
          <div className="h-16">
            <h2 className="m-0 line-clamp-2 font-display text-2xl leading-8 font-bold text-white">
              {meal.title}
            </h2>
          </div>
          <p className="m-0 text-xs text-[#cfa69b] italic">
            by{" "}
            {meal.source_url ? (
              <a
                href={meal.source_url}
                target="_blank"
                rel="noreferrer"
                className="text-[#cfa69b] hover:text-[#ffc905]"
              >
                {meal.source_name || meal.creator}
              </a>
            ) : (
              meal.creator
            )}
          </p>
        </div>
      </header>
      <div className="flex flex-1 flex-col">
        <Suspense fallback={<CardSummary summary="" />}>
          <CardDescription meal={meal} />
        </Suspense>
        <div className="mt-auto p-4 text-right">
          <Link
            href={`/meals/${meal.slug}`}
            className="inline-block rounded-lg bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-4 py-2 font-bold text-white no-underline transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_12px_rgba(242,100,18,0.8)]"
          >
            View Recipe
          </Link>
        </div>
      </div>
    </article>
  );
}

export default function MealsPage() {
  return (
    <main className="mx-auto w-full max-w-6xl px-6 pb-20">
      <header className="mx-auto max-w-3xl pt-16 pb-12 text-center">
        <h1 className="mb-4 font-display text-4xl leading-tight font-bold text-white">
          Delicious meals, created{" "}
          <span className="text-[#ffc905]">by you</span>
        </h1>
        <p className="mb-6 text-[1.15rem] leading-[1.6] text-[#ddd6cb]">
          Choose your favorite recipe and cook it yourself. It is easy and fun!
        </p>
        <div className="flex flex-wrap items-center justify-center gap-3">
          <Link
            href="/meals/create"
            className="inline-block rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] no-underline transition hover:bg-[#fd4715] hover:text-white focus-visible:text-white"
          >
            Add a Recipe
          </Link>
          <Link
            href="/meals/search"
            className="inline-block rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] no-underline transition hover:bg-[#fd4715] hover:text-white focus-visible:text-white"
          >
            Find a recipe
          </Link>
        </div>
      </header>
      <ul className="m-0 grid list-none grid-cols-1 gap-8 p-0 sm:grid-cols-2 lg:grid-cols-3">
        {getMeals().map((meal) => (
          <li key={meal.slug} className="flex">
            <MealCard meal={meal} />
          </li>
        ))}
      </ul>
    </main>
  );
}
