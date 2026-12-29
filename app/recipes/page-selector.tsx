"use client";

import { useRouter } from "next/navigation";

import { PER_PAGE_OPTIONS } from "./pagination";

export default function PageSelector({
  currentPerPage,
}: {
  currentPerPage: number;
}) {
  const router = useRouter();
  return (
    <label className="flex items-center gap-2 text-sm text-[#ddd6cb]">
      <span>Per page</span>
      <select
        value={currentPerPage}
        aria-label="Recipes per page"
        onChange={(event) => {
          const nextPerPage = event.target.value;
          router.push(`/recipes?page=1&perPage=${nextPerPage}`);
        }}
        className="rounded-lg border border-[#4a3b32] bg-[#1c1614] px-3 py-2 text-[#ddd6cb]"
      >
        {PER_PAGE_OPTIONS.map((option) => (
          <option key={option} value={option}>
            {option}
          </option>
        ))}
      </select>
    </label>
  );
}
