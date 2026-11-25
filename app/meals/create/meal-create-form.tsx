"use client";

import { useEffect, useRef, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import { createMealAction } from "./actions";
import { validateMealFields } from "./validation";

import { cropOutputSize, isRedirectError } from "./meal-create-form-utils";

const labelClassName = "block text-sm font-semibold text-[#cfa69b]";
const fieldClassName =
  "mt-2 w-full rounded-lg border border-[#4a3b32] bg-[#1c1614] px-4 py-3 text-base text-[#ddd6cb] outline-none transition placeholder:text-[#8d746b] focus:border-[#ffc905] focus:ring-2 focus:ring-[#ffc905]/30";

export default function MealCreateForm() {
  const [title, setTitle] = useState("");
  const [summary, setSummary] = useState("");
  const [ingredients, setIngredients] = useState("");
  const [instructions, setInstructions] = useState("");
  const [tags, setTags] = useState<string[]>([]);
  const [tagDraft, setTagDraft] = useState("");

  const [imageSrc, setImageSrc] = useState<string | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  const [croppedAreaPixels, setCroppedAreaPixels] = useState<Area | null>(null);
  const [croppedFile, setCroppedFile] = useState<File | null>(null);
  const [croppedPreviewUrl, setCroppedPreviewUrl] = useState<string | null>(
    null,
  );
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const imageSrcRef = useRef<string | null>(null);
  const croppedPreviewUrlRef = useRef<string | null>(null);
  const cropRef = useRef(crop);
  const zoomRef = useRef(zoom);
  const confirmedViewRef = useRef<{
    x: number;
    y: number;
    zoom: number;
  } | null>(null);
  const cropRequestRef = useRef(0);
  const [errorField, setErrorField] = useState<string | null>(null);

  function clearError() {
    setError(null);
    setErrorField(null);
  }

  function showError(message: string, field: string | null) {
    setError(message);
    setErrorField(field);
  }
  cropRef.current = crop;
  zoomRef.current = zoom;

  useEffect(() => {
    return () => {
      if (imageSrcRef.current) {
        URL.revokeObjectURL(imageSrcRef.current);
      }
      if (croppedPreviewUrlRef.current) {
        URL.revokeObjectURL(croppedPreviewUrlRef.current);
      }
    };
  }, []);

  function replaceImageSrc(next: string | null) {
    if (imageSrcRef.current && imageSrcRef.current !== next) {
      URL.revokeObjectURL(imageSrcRef.current);
    }
    imageSrcRef.current = next;
    setImageSrc(next);
  }

  function replaceCroppedPreview(next: string | null) {
    if (croppedPreviewUrlRef.current && croppedPreviewUrlRef.current !== next) {
      URL.revokeObjectURL(croppedPreviewUrlRef.current);
    }
    croppedPreviewUrlRef.current = next;
    setCroppedPreviewUrl(next);
  }

  function invalidateConfirmedCrop(
    nextCrop: { x: number; y: number },
    nextZoom: number,
  ) {
    const saved = confirmedViewRef.current;
    if (!saved) {
      return;
    }

    const moved =
      Math.abs(saved.x - nextCrop.x) > 0.5 ||
      Math.abs(saved.y - nextCrop.y) > 0.5 ||
      Math.abs(saved.zoom - nextZoom) > 0.01;
    if (!moved) {
      return;
    }

    cropRequestRef.current += 1;
    confirmedViewRef.current = null;
    setCroppedFile(null);
    replaceCroppedPreview(null);
    showError("The crop changed. Click Use crop again.", "image");
  }

  function handleCropChange(nextCrop: { x: number; y: number }) {
    setCrop(nextCrop);
    invalidateConfirmedCrop(nextCrop, zoomRef.current);
  }

  function handleZoomChange(nextZoom: number) {
    setZoom(nextZoom);
    invalidateConfirmedCrop(cropRef.current, nextZoom);
  }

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

    clearError();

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
      clearError();
    } else if (event.key === "Backspace" && tagDraft === "") {
      clearError();
      setTags((current) => current.slice(0, -1));
    }
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }
    cropRequestRef.current += 1;
    replaceImageSrc(URL.createObjectURL(file));
    setCrop({ x: 0, y: 0 });
    setZoom(1);
    setCroppedAreaPixels(null);
    setCroppedFile(null);
    replaceCroppedPreview(null);
    confirmedViewRef.current = null;
    clearError();
  }

  async function confirmCrop() {
    if (!imageSrc || !croppedAreaPixels) {
      showError(
        "Wait for the photo to finish loading, then click Use crop.",
        "image",
      );
      return;
    }

    const requestId = ++cropRequestRef.current;
    const source = imageSrc;
    const area = croppedAreaPixels;
    const view = { x: crop.x, y: crop.y, zoom };

    try {
      const image = new Image();
      image.src = source;
      await image.decode();
      if (requestId !== cropRequestRef.current) {
        return;
      }

      if (area.width < 1 || area.height < 1) {
        showError("Could not crop that photo. Try a different image.", "image");
        return;
      }

      const output = cropOutputSize(area.width, area.height);
      const canvas = document.createElement("canvas");
      canvas.width = output.width;
      canvas.height = output.height;

      const ctx = canvas.getContext("2d");
      if (!ctx) {
        showError("Could not crop that photo. Try a different image.", "image");
        return;
      }

      ctx.drawImage(
        image,
        area.x,
        area.y,
        area.width,
        area.height,
        0,
        0,
        output.width,
        output.height,
      );

      const blob = await new Promise<Blob | null>((resolve) => {
        canvas.toBlob(resolve, "image/jpeg", 0.85);
      });
      if (requestId !== cropRequestRef.current) {
        return;
      }
      if (!blob) {
        showError("Could not crop that photo. Try a different image.", "image");
        return;
      }

      const file = new File([blob], "meal.jpg", { type: "image/jpeg" });
      setCroppedFile(file);
      replaceCroppedPreview(URL.createObjectURL(file));
      confirmedViewRef.current = view;
      clearError();
    } catch {
      if (requestId !== cropRequestRef.current) {
        return;
      }
      showError("Could not crop that photo. Try a different image.", "image");
    }
  }

  const handleSubmit = async (event: React.SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    clearError();
    if (isSubmitting) {
      return;
    }
    const formData = new FormData(event.currentTarget);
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
    const fields = validateMealFields({
      title: String(formData.get("title") ?? ""),
      summary: String(formData.get("summary") ?? ""),
      instructions: String(formData.get("instructions") ?? ""),
      ingredients: String(formData.get("ingredients") ?? ""),
      creator: String(formData.get("creator") ?? ""),
      creatorEmail: String(formData.get("creator_email") ?? ""),
      tags: submittedTags.join(", "),
    });
    if (!fields.ok) {
      setErrorField(fields.field ?? null);
      setError(fields.message);
      return;
    }
    if (!croppedFile) {
      setErrorField("image");

      setError(
        imageSrc
          ? "Click Use crop before adding the recipe."
          : "Choose a photo and click Use crop before adding the recipe.",
      );
      return;
    }
    formData.set("title", fields.title);
    formData.set("summary", fields.summary);
    formData.set("instructions", fields.instructions);
    formData.set("ingredients", fields.ingredients);
    formData.set("creator", fields.creator);
    formData.set("creator_email", fields.creatorEmail);
    formData.set("tags", fields.tags);
    formData.set("image", croppedFile);
    setIsSubmitting(true);
    try {
      const result = await createMealAction(formData);
      if (!result.success) {
        showError(result.message, result.field ?? null);
        setIsSubmitting(false);
      }
    } catch (error) {
      if (isRedirectError(error)) {
        throw error;
      }
      showError("Failed to create the recipe. Please try again.", null);
      setIsSubmitting(false);
    }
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
        noValidate
        className="mx-auto max-w-2xl space-y-6 rounded-lg bg-linear-to-r from-[#2c1e19] to-[#25200f] p-6 text-[#ddd6cb] shadow-[0_0_12px_rgba(0,0,0,0.3)] sm:p-8"
        onSubmit={handleSubmit}
      >
        <div>
          <label htmlFor="image" className={labelClassName}>
            Photo
          </label>
          <input
            id="image"
            type="file"
            accept="image/png, image/jpeg"
            aria-invalid={errorField === "image"}
            aria-describedby={
              errorField === "image" ? "meal-form-error" : undefined
            }
            className="mt-2 block text-sm text-[#ddd6cb]"
            onChange={handleImageChange}
          />

          {imageSrc && (
            <div className="relative mt-4 h-80 overflow-hidden rounded-lg bg-[#1c1614]">
              <Cropper
                image={imageSrc}
                crop={crop}
                zoom={zoom}
                aspect={16 / 9}
                onCropChange={handleCropChange}
                onZoomChange={handleZoomChange}
                onCropComplete={(_croppedArea: Area, areaPixels: Area) =>
                  setCroppedAreaPixels(areaPixels)
                }
              />
            </div>
          )}

          {imageSrc && (
            <label className="mt-4 block text-sm text-[#a89288]">
              Zoom
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={zoom}
                onChange={(event) =>
                  handleZoomChange(Number(event.target.value))
                }
                className="mt-2 block w-full"
              />
            </label>
          )}

          {imageSrc && (
            <button
              type="button"
              onClick={confirmCrop}
              className="mt-4 rounded-full px-5 py-2.5 font-semibold text-[#ffc905] ring-1 ring-[#ffc905]"
            >
              Use crop
            </button>
          )}

          {/* Preview of the file that will be uploaded, after the user confirms. */}
          {croppedPreviewUrl && (
            <img
              src={croppedPreviewUrl}
              alt="Cropped recipe photo"
              className="mt-4 h-48 w-full rounded-lg object-cover"
            />
          )}
        </div>

        <div>
          <label htmlFor="title" className={labelClassName}>
            Recipe Title
          </label>
          <input
            type="text"
            id="title"
            name="title"
            required
            placeholder="Creamy tomato pasta"
            className={`${fieldClassName} ${errorField === "title" ? "border-[#f9572a]/40" : ""}`}
            aria-invalid={errorField === "title"}
            aria-describedby={
              errorField === "title" ? "meal-form-error" : undefined
            }
            value={title}
            onChange={(event) => {
              setTitle(event.target.value);
              clearError();
            }}
          />
        </div>

        <div>
          <label htmlFor="summary" className={labelClassName}>
            Recipe Summary
          </label>
          <textarea
            name="summary"
            id="summary"
            required
            rows={3}
            placeholder="A weeknight pasta with a bright tomato sauce."
            className={`${fieldClassName} resize-y ${errorField === "summary" ? "border-[#f9572a]/40" : ""}`}
            aria-invalid={errorField === "summary"}
            aria-describedby={
              errorField === "summary" ? "meal-form-error" : undefined
            }
            value={summary}
            onChange={(event) => {
              setSummary(event.target.value);
              clearError();
            }}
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
              className={`${fieldClassName} ${errorField === "creator" ? "border-[#f9572a]/40" : ""}`}
              aria-invalid={errorField === "creator"}
              aria-describedby={
                errorField === "creator" ? "meal-form-error" : undefined
              }
              onChange={() => clearError()}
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
              pattern="^(?:[A-Za-z0-9_'+\\-]+\\.)*[A-Za-z0-9_'+\\-]*[A-Za-z0-9_+-]@(?:[A-Za-z0-9][A-Za-z0-9\\-]*\\.)+[A-Za-z]{2,}$"
              placeholder="john.doe@example.com"
              className={`${fieldClassName} ${errorField === "creatorEmail" ? "border-[#f9572a]/40" : ""}`}
              aria-invalid={errorField === "creatorEmail"}
              aria-describedby={
                errorField === "creatorEmail" ? "meal-form-error" : undefined
              }
              onChange={() => clearError()}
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
              className={`${fieldClassName} ${errorField === "ingredients" ? "border-[#f9572a]/40" : ""}`}
              aria-invalid={errorField === "ingredients"}
              aria-describedby={
                errorField === "ingredients" ? "meal-form-error" : undefined
              }
              value={ingredients}
              onChange={(event) => {
                setIngredients(event.target.value);
                clearError();
              }}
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
              className={`${fieldClassName} resize-y ${errorField === "instructions" ? "border-[#f9572a]/40" : ""}`}
              aria-invalid={errorField === "instructions"}
              aria-describedby={
                errorField === "instructions" ? "meal-form-error" : undefined
              }
              value={instructions}
              onChange={(event) => {
                setInstructions(event.target.value);
                clearError();
              }}
            />
          </div>
        </div>

        <div>
          <label htmlFor="tagDraft" className={labelClassName}>
            Tags
          </label>
          <div
            className={`mt-2 flex min-h-13 flex-wrap items-center gap-2 rounded-lg border border-[#4a3b32] bg-[#1c1614] px-3 py-2 transition focus-within:border-[#ffc905] focus-within:ring-2 focus-within:ring-[#ffc905]/30 ${errorField === "tags" ? "border-[#f9572a]/40" : ""}`}
          >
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
                  onClick={() => {
                    setTags((current) =>
                      current.filter((item) => item !== tag),
                    );
                    clearError();
                  }}
                >
                  ×
                </button>
              </span>
            ))}
            <input
              id="tagDraft"
              name="tagDraft"
              value={tagDraft}
              onChange={handleTagChange}
              onKeyDown={handleTagKeyDown}
              required={tags.length === 0}
              placeholder={tags.length === 0 ? "pasta, vegetarian" : ""}
              className={`min-w-32 flex-1 bg-transparent py-1 text-base text-[#ddd6cb] outline-none placeholder:text-[#8d746b] ${errorField === "tags" ? "border-[#f9572a]/40" : ""}`}
              aria-invalid={errorField === "tags"}
              aria-describedby={
                errorField === "tags" ? "meal-form-error" : undefined
              }
            />
          </div>
          <p className="mt-2 mb-0 text-sm text-[#a89288]">
            Separate tags with commas, or press Enter.
          </p>
          <input type="hidden" name="tags" value={tags.join(", ")} />
        </div>

        {error && (
          <p
            id="meal-form-error"
            role="alert"
            className="m-0 rounded-lg border border-[#f9572a]/40 bg-[#f9572a]/10 px-4 py-3 text-sm text-[#ffb4a2]"
          >
            {error}
          </p>
        )}

        <div className="flex justify-end border-t border-white/10 pt-6">
          <button
            type="submit"
            disabled={isSubmitting}
            className="rounded-full bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-6 py-3 font-bold text-white transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_16px_rgba(242,100,18,0.55)] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {isSubmitting ? "Adding..." : "Add Recipe"}
          </button>
        </div>
      </form>
    </main>
  );
}
