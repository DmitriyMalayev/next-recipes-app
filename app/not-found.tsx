import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Page not found",
  description: "The page you are looking for could not be found.",
};

export default function NotFound() {
  return (
    <main className="mx-auto w-full max-w-3xl px-6 pt-16 pb-20 text-center">
      <h1 className="mb-4 font-display text-4xl leading-tight font-bold text-white">
        Page not found
      </h1>
      <p className="mb-8 text-[1.15rem] leading-[1.6] text-[#ddd6cb]">
        This page is missing, or the recipe may have been removed. Head back to
        the recipes list or the homepage to keep cooking.
      </p>
      <div className="flex flex-wrap items-center justify-center gap-3">
        <Link
          href="/recipes"
          className="inline-block rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] no-underline transition hover:bg-[#fd4715] hover:text-white focus-visible:text-white"
        >
          Browse recipes
        </Link>
        <Link
          href="/"
          className="inline-block rounded-full px-5 py-2.5 font-semibold text-[#ffc905] no-underline ring-1 ring-[#ffc905] transition hover:bg-[#ffc905] hover:text-[#f9572a] focus-visible:text-[#f9572a]"
        >
          Back home
        </Link>
      </div>
    </main>
  );
}
