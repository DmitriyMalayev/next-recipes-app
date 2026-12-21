const MAX_CROP_EDGE = 1600;
const INVISIBLE_CHARACTERS = /[\u200B-\u200D\u2060\uFEFF]/g;

export function stripInvisible(value: string) {
  return value.replace(INVISIBLE_CHARACTERS, "");
}

export function cropOutputSize(width: number, height: number) {
  const longest = Math.max(width, height);
  const scale = longest > MAX_CROP_EDGE ? MAX_CROP_EDGE / longest : 1;
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  };
}

export function isRedirectError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "digest" in error &&
    typeof error.digest === "string" &&
    error.digest.startsWith("NEXT_REDIRECT")
  );
}

export function cropViewMoved(
  saved: { x: number; y: number; zoom: number },
  nextCrop: { x: number; y: number },
  nextZoom: number,
) {
  return (
    Math.abs(saved.x - nextCrop.x) > 0.5 ||
    Math.abs(saved.y - nextCrop.y) > 0.5 ||
    Math.abs(saved.zoom - nextZoom) > 0.01
  );
}

export function tagsFromText(value: string) {
  return value
    .split(",")
    .map((tag) => stripInvisible(tag).trim())
    .filter(Boolean);
}

export function mergeTags(current: string[], incoming: string[]) {
  const seen = new Set(current.map((tag) => tag.toLowerCase()));
  const merged = [...current];

  for (const tag of incoming) {
    const key = tag.toLowerCase();
    if (seen.has(key)) {
      continue;
    }
    seen.add(key);
    merged.push(tag);
  }

  return merged;
}

export function splitTagDraft(value: string) {
  const parts = value.split(",");
  const draft = parts.pop() ?? "";
  return { committed: parts.join(","), draft };
}

export function withPendingTag(tags: string[], draft: string) {
  const pendingTag = stripInvisible(draft).trim();
  const submittedTags = [...tags];

  if (
    pendingTag &&
    !submittedTags.some((tag) => tag.toLowerCase() === pendingTag.toLowerCase())
  ) {
    submittedTags.push(pendingTag);
  }

  return submittedTags;
}

export function recipeFieldInput(formData: FormData, tags: string[]) {
  return {
    title: String(formData.get("title") ?? ""),
    summary: String(formData.get("summary") ?? ""),
    instructions: String(formData.get("instructions") ?? ""),
    ingredients: String(formData.get("ingredients") ?? ""),
    creator: String(formData.get("creator") ?? ""),
    creatorEmail: String(formData.get("creator_email") ?? ""),
    tags: tags.join(", "),
  };
}
