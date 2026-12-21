"use server";

import { randomUUID } from "node:crypto";
import fs from "node:fs/promises";
import path from "node:path";
import { createRecipe, root } from "@/lib/recipes";
import slugify from "slugify";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { validateRecipeFields } from "./validation";
import { fileTypeFromBuffer } from "file-type";
import { recipeFieldInput, tagsFromText } from "./recipe-create-form-utils";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
const ALLOWED_IMAGE_EXTENSIONS = new Set(["jpg", "png", "gif", "webp"]);
const INVALID_IMAGE_MESSAGE = "Invalid image please upload a valid image";
const INVALID_TITLE_MESSAGE = "Use a title with letters or numbers.";

const FIELD_MESSAGES = {
  image: INVALID_IMAGE_MESSAGE,
  title: INVALID_TITLE_MESSAGE,
  default: "Failed to create the recipe. Please try again.",
};

function invalidField(message: string, field: string | null) {
  return {
    success: false as const,
    message,
    field,
  } as const;
}

export async function createRecipeAction(formData: FormData) {

  const image = formData.get("image");
  const tagsString = String(formData.get("tags") ?? "");

  const fields = validateRecipeFields(
    recipeFieldInput(formData, tagsFromText(tagsString)),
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

  const uploadDir = path.join(root, "public", "uploads");

  let fileName = "";
  let wroteFile = false;

  try {

    if (!(image instanceof File)) {
      return invalidField(FIELD_MESSAGES.image, "image");
    }
    const bytes = new Uint8Array(await image.arrayBuffer());
    const fileTypeResult = await fileTypeFromBuffer(bytes);
    const extension = fileTypeResult?.ext ?? "";
    if (
      !ALLOWED_IMAGE_EXTENSIONS.has(extension) ||
      !fileTypeResult?.mime.startsWith("image/") ||
      bytes.length > MAX_IMAGE_BYTES
    ) {
      return invalidField(FIELD_MESSAGES.image, "image");
    }

    const slug = slugify(title, { lower: true, strict: true });
    if (!slug) {
      return invalidField(FIELD_MESSAGES.title, "title" as const);
    }

    fileName = `${Date.now()}-${randomUUID()}.${extension}`;
    await fs.mkdir(uploadDir, { recursive: true });
    wroteFile = true;
    await fs.writeFile(
      `${uploadDir}${path.sep}${fileName}`,
      Buffer.from(bytes),
    );
    const imageUrl = `/uploads/${fileName}`;

    createRecipe({
      slug,
      title,
      summary,
      instructions,
      ingredients,
      creator,
      creator_email: creatorEmail,
      tags,
      image: imageUrl,
      spoonacular_id: null,
      source_name: null,
      source_url: null,
    });
  } catch (error) {

    console.error("Failed to create recipe", error);
    if (wroteFile) {
      await fs
        .unlink(`${uploadDir}${path.sep}${fileName}`)
        .catch((unlinkError) => {
          console.error("Failed to delete upload file", unlinkError);
        });
    }
    if (isDatabaseBusy(error)) {
      return {
        success: false as const,
        status: 503,
        retryAfter: 5,
        message: "Someone else is saving right now, try again.",
        field: null,
      };
    }
    return invalidField(FIELD_MESSAGES.default, null);
  }

  revalidatePath("/recipes");
  redirect("/recipes");
}

function isDatabaseBusy(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const record = error as { message?: unknown; code?: unknown };
  const message = String(record.message ?? "").toLowerCase();
  if (message.includes("database is locked") || message.includes("busy")) {
    return true;
  }
  const code = String(record.code ?? "").toUpperCase();
  return code.startsWith("SQLITE_BUSY") || code.startsWith("SQLITE_LOCKED");
}
