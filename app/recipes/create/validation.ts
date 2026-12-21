import * as z from "zod";
import { stripInvisible } from "./recipe-create-form-utils";

const fieldOrder = [
  "title",
  "summary",
  "creator",
  "creatorEmail",
  "ingredients",
  "instructions",
  "tags",
] as const;

function requiredText(message: string) {
  return z
    .string({ error: message })
    .overwrite(stripInvisible)
    .trim()
    .min(1, message);
}

export const recipeFieldsSchema = z.object({
  title: requiredText("Title is required"),
  summary: requiredText("Summary is required"),
  creator: requiredText("Creator is required"),
  creatorEmail: requiredText("Creator email is required").pipe(
    z.email("Please enter a valid email."),
  ),
  ingredients: requiredText("Ingredients are required"),
  instructions: requiredText("Instructions are required"),
  tags: z
    .string({ error: "Please enter at least one tag." })
    .overwrite((value) =>
      value
        .split(",")
        .map((tag) => stripInvisible(tag).trim())
        .filter((tag) => tag.length > 0)
        .join(", "),
    )
    .min(1, "Please enter at least one tag."),
});

export type RecipeFieldInput = z.input<typeof recipeFieldsSchema>;
export type RecipeFieldValues = z.output<typeof recipeFieldsSchema>;

export type RecipeFieldResult =
  | { ok: false; message: string; field?: string }
  | ({ ok: true } & RecipeFieldValues);

function firstIssue(error: z.ZodError) {
  const root = error.issues.find((item) => item.path.length === 0);
  if (root) {
    return { message: root.message };
  }
  for (const field of fieldOrder) {
    const issue = error.issues.find((item) => item.path[0] === field);
    if (issue) {
      return { message: issue.message, field };
    }
  }
  return { message: "Check the form and try again." };
}

export function validateRecipeFields(fields: RecipeFieldInput): RecipeFieldResult {
  const parsed = recipeFieldsSchema.safeParse(fields);
  if (!parsed.success) {
    const issue = firstIssue(parsed.error);
    return { ok: false, message: issue.message, field: issue.field };
  }
  return { ok: true, ...parsed.data };
}
