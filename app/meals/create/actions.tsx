"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { createMeal, getMealDetails } from "@/lib/meals";
import slugify from "slugify";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { validateMealFields } from "./validation";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

function imageExtension(bytes: Uint8Array): ".jpg" | ".png" | null {
  if (
    bytes.length >= 3 &&
    bytes[0] === 0xff &&
    bytes[1] === 0xd8 &&
    bytes[2] === 0xff
  ) {
    return ".jpg";
  }
  if (
    bytes.length >= 8 &&
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return ".png";
  }
  return null;
}

function uniqueSlug(title: string) {
  const base = slugify(title, { lower: true, strict: true });
  if (!base) {
    return null;
  }

  let slug = base;
  let suffix = 2;
  while (getMealDetails(slug)) {
    if (suffix > 100) {
      return null;
    }
    slug = `${base}-${suffix}`;
    suffix += 1;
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

  if (!fields.ok) {
    return {
      success: false,
      message: fields.message,
      field: fields.field,
    };
  }
  if (!(image instanceof File) || !image.size || image.size > MAX_IMAGE_BYTES) {
    return {
      success: false,
      message: "Invalid image please upload a valid image",
      field: "image",
    };
  }
  const {
    title,
    summary,
    instructions,
    ingredients,
    creator,
    creatorEmail,
    tags,
  } = fields;
  const uploadDir = path.join(process.cwd(), "public", "uploads");
  let fileName = "";
  let wroteFile = false;

  try {
    const bytes = new Uint8Array(await image.arrayBuffer());
    const extension = imageExtension(bytes);
    if (!extension || bytes.length > MAX_IMAGE_BYTES) {
      return {
        success: false,
        message: "Invalid image please upload a valid image",
        field: "image",
      };
    }

    const slug = uniqueSlug(title);
    if (!slug) {
      return {
        success: false,
        message: "Use a title with letters or numbers.",
        field: "title",
      };
    }

    fileName = `${Date.now()}${extension}`;
    await fs.mkdir(uploadDir, { recursive: true });
    await fs.writeFile(
      `${uploadDir}${path.sep}${fileName}`,
      Buffer.from(bytes),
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
      field: undefined,
    };
  }
  revalidatePath("/meals");
  redirect("/meals");
}
