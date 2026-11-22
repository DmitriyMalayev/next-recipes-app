"use client";
import { useState } from "react";
import ImagePicker from "../image-picker";

const labelClassName = "block text-sm font-semibold text-[#cfa69b]";
const fieldClassName =
  "mt-2 w-full rounded-lg border border-[#4a3b32] bg-[#1c1614] px-4 py-3 text-base text-[#ddd6cb] outline-none transition placeholder:text-[#8d746b] focus:border-[#ffc905] focus:ring-2 focus:ring-[#ffc905]/30";

export default function CreateMealPage() {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [instructions, setInstructions] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");

  function addTags(value: string) {
    const nextTags = value
      .split(",")
      .map((tag) => tag.trim())
      .filter(Boolean);

    if (nextTags.length === 0) {
      return;
    }

    setTags((current) => {
      const seen = new Set(current.map((tag) => tag.toLowerCase()));
      const merged = [...current];

      for (const tag of nextTags) {
        const key = tag.toLowerCase();
        if (seen.has(key)) {
          continue;
        }
        seen.add(key);
        merged.push(tag);
      }

      return merged;
    });
  }

  function handleTagChange(event: React.ChangeEvent<HTMLInputElement>) {
    const value = event.target.value;

    if (!value.includes(",")) {
      setTagDraft(value);
      return;
    }

    const parts = value.split(",");
    const draft = parts.pop() ?? "";
    addTags(parts.join(","));
    setTagDraft(draft);
  }

  function handleTagKeyDown(event: React.KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Enter") {
      event.preventDefault();
      addTags(tagDraft);
      setTagDraft("");
    } else if (event.key === "Backspace" && tagDraft === "") {
      setTags((current) => current.slice(0, -1));
    }
  }

  const handleSubmit = async (e: React.SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    const formData = new FormData(e.target);
    const pendingTag = tagDraft.trim();
    const submittedTags = [...tags];

    if (
      pendingTag &&
      !submittedTags.some(
        (tag) => tag.toLowerCase() === pendingTag.toLowerCase(),
      )
    ) {
      submittedTags.push(pendingTag);
    }

    formData.set("tags", submittedTags.join(", "));
    const response = await fetch("/api/create-meal", {
      method: "POST",
      body: formData,
    });
    const result = await response.json();
    if (!response.ok) {
      console.error(result);
      return;
    }
    console.log(result);
  };

  return (
    <main className="mx-auto w-full max-w-6xl px-6 pb-20">
      <header className="mx-auto max-w-2xl pt-12 pb-8 text-center">
        <h1 className="mb-3 font-display text-4xl leading-tight font-bold text-white">
          Add a Recipe
        </h1>
        <p className="m-0 text-[1.05rem] leading-relaxed text-[#ddd6cb]">
          Share a dish you love. Add the ingredients, the steps, and a photo.
        </p>
      </header>
      <form
        className="mx-auto max-w-2xl space-y-6 rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] p-6 text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)] sm:p-8"
        onSubmit={handleSubmit}
      >
        <ImagePicker label="Photo" name="image" />

        <div>
          <label htmlFor="title" className={labelClassName}>
            Recipe Title
          </label>
          <input
            type="text"
            id="title"
            name="title"
            placeholder="Creamy tomato pasta"
            className={fieldClassName}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
          />
        </div>

        <div>
          <label htmlFor="summary" className={labelClassName}>
            Recipe Summary
          </label>
          <textarea
            name="summary"
            id="summary"
            rows={3}
            placeholder="A weeknight pasta with a bright tomato sauce."
            className={`${fieldClassName} resize-y`}
            value={summary}
            onChange={(e) => setSummary(e.target.value)}
          />
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="creator" className={labelClassName}>
              Your name
            </label>
            <input
              type="text"
              id="creator"
              name="creator"
              required
              placeholder="John Doe"
              className={fieldClassName}
            />
          </div>
          <div>
            <label htmlFor="creator_email" className={labelClassName}>
              Your email
            </label>
            <input
              type="email"
              id="creator_email"
              name="creator_email"
              required
              placeholder="john.doe@example.com"
              className={fieldClassName}
            />
          </div>
        </div>
        <div className="grid gap-6 md:grid-cols-2">
          <div>
            <label htmlFor="ingredients" className={labelClassName}>
              Ingredients
            </label>
            <textarea
              name="ingredients"
              required
              id="ingredients"
              rows={8}
              placeholder={"200g pasta\n2 cloves garlic\n1 can tomatoes"}
              className={`${fieldClassName} resize-y`}
              value={ingredients}
              onChange={(e) => setIngredients(e.target.value)}
            />
          </div>
          <div>
            <label htmlFor="instructions" className={labelClassName}>
              Instructions
            </label>
            <textarea
              name="instructions"
              id="instructions"
              required
              rows={8}
              placeholder="Describe each step, one after another."
              className={`${fieldClassName} resize-y`}
              value={instructions}
              onChange={(e) => setInstructions(e.target.value)}
            />
          </div>
        </div>

        <div>
          <label htmlFor="tagDraft" className={labelClassName}>
            Tags
          </label>
          <div className="mt-2 flex min-h-13 flex-wrap items-center gap-2 rounded-lg border border-[#4a3b32] bg-[#1c1614] px-3 py-2 transition focus-within:border-[#ffc905] focus-within:ring-2 focus-within:ring-[#ffc905]/30">
            {tags.map((tag) => (
              <span
                key={tag}
                className="inline-flex items-center gap-1 rounded-full bg-[#3a2a22] px-2.5 py-1 text-sm text-[#ffc905]"
              >
                {tag}
                <button
                  type="button"
                  className="leading-none text-[#cfa69b] hover:text-white"
                  aria-label={`Remove ${tag}`}
                  onClick={() =>
                    setTags((current) => current.filter((item) => item !== tag))
                  }
                >
                  ×
                </button>
              </span>
            ))}
            <input
              id="tagDraft"
              value={tagDraft}
              onChange={handleTagChange}
              onKeyDown={handleTagKeyDown}
              required={tags.length === 0}
              placeholder={tags.length === 0 ? "pasta, vegetarian" : ""}
              className="min-w-32 flex-1 bg-transparent py-1 text-base text-[#ddd6cb] outline-none placeholder:text-[#8d746b]"
            />
          </div>
          <p className="mt-2 mb-0 text-sm text-[#a89288]">
            Separate tags with commas, or press Enter.
          </p>
          <input type="hidden" name="tags" value={tags.join(", ")} />
        </div>

        <div className="flex justify-end border-t border-white/10 pt-6">
          <button
            type="submit"
            className="rounded-full bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-6 py-3 font-bold text-white transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_16px_rgba(242,100,18,0.55)]"
          >
            Add Recipe
          </button>
        </div>
      </form>
    </main>
  );
}
