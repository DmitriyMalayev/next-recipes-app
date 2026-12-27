import slugifyPackage from "slugify";

export function slugify(text: string) {
  return slugifyPackage(text, { lower: true, strict: true });
}

