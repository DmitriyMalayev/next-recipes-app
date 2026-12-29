export const DEFAULT_PER_PAGE = 48;
export const PER_PAGE_OPTIONS = [6, 12, 24, 48, 96] as const;

export type PerPageOption = (typeof PER_PAGE_OPTIONS)[number];

export function firstSearchParam(
  value: string | string[] | undefined,
): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

export function parsePerPage(value: string | string[] | undefined): number {
  const parsed = Number.parseInt(firstSearchParam(value) || String(DEFAULT_PER_PAGE), 10);
  return PER_PAGE_OPTIONS.includes(parsed as PerPageOption)
    ? parsed
    : DEFAULT_PER_PAGE;
}

export function parsePage(
  value: string | string[] | undefined,
  totalPages: number,
): number {
  const parsed = Math.max(
    1,
    Number.parseInt(firstSearchParam(value) || "1", 10) || 1,
  );
  return Math.min(parsed, Math.max(1, totalPages));
}

export function countTotalPages(recipeCount: number, perPage: number): number {
  return Math.max(1, Math.ceil(recipeCount / perPage) || 1);
}
