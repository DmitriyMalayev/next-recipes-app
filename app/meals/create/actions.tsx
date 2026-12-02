"use server";

import fs from "node:fs/promises";
import path from "node:path";
import { createMeal, getMealDetails } from "@/lib/meals";
import slugify from "slugify";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { validateMealFields } from "./validation";
import { fileTypeFromBuffer } from "file-type";
import { mealFieldInput, tagsFromText } from "./meal-create-form-utils";
const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const INVALID_IMAGE_MESSAGE = "Invalid image please upload a valid image";
const INVALID_TITLE_MESSAGE = "Use a title with letters or numbers.";

const FIELD_MESSAGES = {
  image: INVALID_IMAGE_MESSAGE,
  title: INVALID_TITLE_MESSAGE,
  default: "Failed to create the recipe. Please try again.",
};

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
function invalidField(message: string, field: string | null) {
  return {
    success: false as const,
    message,
    field,
  } as const;
}

export async function createMealAction(formData: FormData) {
  const image = formData.get("image");
  const tagsString = String(formData.get("tags") ?? "");

  const fields = validateMealFields(
    mealFieldInput(formData, tagsFromText(tagsString)),
  );

  if (!fields.ok) {
    return invalidField(
      fields.message ?? "Invalid fields",
      fields.field ?? null,
    );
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
    if (
      !(image instanceof File) ||
      !image.size ||
      image.size > MAX_IMAGE_BYTES
    ) {
      return invalidField(FIELD_MESSAGES.image, "image");
    }
    const bytes = new Uint8Array(await image.arrayBuffer());
    const fileTypeResult = await fileTypeFromBuffer(bytes);
    const extension = fileTypeResult?.ext ? `.${fileTypeResult.ext}` : null;
    if (!extension || bytes.length > MAX_IMAGE_BYTES) {
      return invalidField(FIELD_MESSAGES.image, "image");
    }

    const slug = uniqueSlug(title);
    if (!slug) {
      return invalidField(FIELD_MESSAGES.title, "title" as const);
    }

    fileName = `${Date.now()}${extension}`;
    await fs.mkdir(uploadDir, { recursive: true }); 
    wroteFile = true;
    await fs.writeFile(
      `${uploadDir}${path.sep}${fileName}`,
      Buffer.from(bytes),
    );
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
    return invalidField(FIELD_MESSAGES.default, null);
  }
  revalidatePath("/meals");
  redirect("/meals");
}
