export type MealFieldInput = {
  title: string;
  summary: string;
  instructions: string;
  ingredients: string;
  creator: string;
  creatorEmail: string;
  tags: string;
};

export type MealFieldValues = {
  title: string;
  summary: string;
  instructions: string;
  ingredients: string;
  creator: string;
  creatorEmail: string;
  tags: string;
};

export type MealFieldResult =
  | { ok: false; message: string }
  | ({ ok: true } & MealFieldValues);

function requiredText(value: string, message: string) {
  const text = value.trim();
  if (!text) {
    return { ok: false as const, message };
  }
  return { ok: true as const, text };
}

export function validateMealFields(fields: MealFieldInput): MealFieldResult {
  const title = requiredText(fields.title, "Please enter a title.");
  if (!title.ok) {
    return title;
  }

  const summary = requiredText(fields.summary, "Please enter a summary.");
  if (!summary.ok) {
    return summary;
  }

  const creator = requiredText(fields.creator, "Please enter your name.");
  if (!creator.ok) {
    return creator;
  }

  const creatorEmail = requiredText(
    fields.creatorEmail,
    "Please enter your email.",
  );
  if (!creatorEmail.ok) {
    return creatorEmail;
  }

  const ingredients = requiredText(
    fields.ingredients,
    "Please enter the ingredients.",
  );
  if (!ingredients.ok) {
    return ingredients;
  }

  const instructions = requiredText(
    fields.instructions,
    "Please enter the instructions.",
  );
  if (!instructions.ok) {
    return instructions;
  }

  const tags = fields.tags
    .split(",")
    .map((tag) => tag.trim())
    .filter(Boolean);
  if (tags.length === 0) {
    return { ok: false, message: "Please enter at least one tag." };
  }

  return {
    ok: true,
    title: title.text,
    summary: summary.text,
    instructions: instructions.text,
    ingredients: ingredients.text,
    creator: creator.text,
    creatorEmail: creatorEmail.text,
    tags: tags.join(", "),
  };
}
