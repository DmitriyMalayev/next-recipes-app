"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { createMeal, getMealDetails } from "@/lib/meals";
import slugify from "slugify";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { validateMealFields } from "./validation";

function uniqueSlug(title: string) {
  const base = slugify(title, { lower: true, strict: true });
  if (!base) {
    return null;
  }

  let slug = base;
  let suffix = 2;
  while (getMealDetails(slug)) {
    slug = `${base}-${suffix}`;
    suffix += 1;
    if (suffix > 100) {
      return null;
    }
  }

  return slug;
}

export async function createMealAction(formData: FormData) {
  const image = formData.get("image");
  const fields = validateMealFields({
    title: String(formData.get("title") ?? ""),
    summary: String(formData.get("summary") ?? ""),
    instructions: String(formData.get("instructions") ?? ""),
    ingredients: String(formData.get("ingredients") ?? ""),
    creator: String(formData.get("creator") ?? ""),
    creatorEmail: String(formData.get("creator_email") ?? ""),
    tags: String(formData.get("tags") ?? ""),
  });

  if (!(image instanceof File) || !image.size) {
    return {
      success: false,
      message: "Invalid image please upload a valid image",
    };
  }
  if (!fields.ok) {
    return {
      success: false,
      message: fields.message,
    };
  }

  const { title, summary, instructions, ingredients, creator, creatorEmail, tags } =
    fields;
  const fileName = `${Date.now()}${path.extname(image.name) || ".jpg"}`;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  let wroteFile = false;

  try {
    const slug = uniqueSlug(title);
    if (!slug) {
      return {
        success: false,
        message: "Use a title with letters or numbers.",
      };
    }

    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(
      `${uploadDir}${path.sep}${fileName}`,
      Buffer.from(await image.arrayBuffer()),
    );
    wroteFile = true;
    const imageUrl = `/uploads/${fileName}`;
    createMeal({
      slug,
      title,
      summary,
      instructions,
      ingredients,
      creator,
      creator_email: creatorEmail,
      tags,
      image: imageUrl,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    });
  } catch (error) {
    console.error("Failed to create meal", error);
    if (wroteFile) {
      try {
        await fs.unlink(`${uploadDir}${path.sep}${fileName}`);
      } catch (unlinkError) {
        console.error("Failed to delete upload file", unlinkError);
      }
    }
    return {
      success: false,
      message: "Failed to create the recipe. Please try again.",
    };
  }
  revalidatePath("/meals");
  redirect("/meals");
}
