import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { getMealDetails } from "@/lib/meals";
import { Suspense } from "react";
import Link from "next/link";
import CopyLink from "../copy-link";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const meal = getMealDetails(slug);

  if (!meal) {
    notFound();
  }

  return {
    title: meal.title,
    description: meal.summary,
  };
}

export default function ShareMealPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <Suspense fallback={<div>Loading...</div>}>
      <ShareMeal params={params} />
    </Suspense>
  );
}

async function ShareMeal({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const recipePath = `/meals/${slug}`;

  const meal = getMealDetails(slug);

  if (!meal) {
    notFound();
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-10 pb-20">
      <h1 className="font-display text-4xl font-bold text-white">
        Share {meal.title}
      </h1>
      <p className="mt-4 text-[#ddd6cb]">{recipePath}</p>
      <CopyLink url={recipePath} />
      <Link
        href={recipePath}
        className="mt-8 block font-semibold text-[#ffc905] no-underline hover:text-[#f9572a]"
      >
        Back to meals
      </Link>
    </main>
  );
}
