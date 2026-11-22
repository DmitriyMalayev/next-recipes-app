"use client";

import { useRef, useState } from "react";
import Image from "next/image";

export default function ImagePicker({
  label,
  name,
}: {
  label: string;
  name: string;
}) {
  const [pickedImage, setPickedImage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const imageInput = useRef<HTMLInputElement>(null);
  const errorId = `${name}-error`;

  function handlePickClick() {
    imageInput.current?.click();
  }

  function showMissingImageError() {
    setError("Please pick an image");
  }

  function handleImageChange(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];

    if (!file) {
      setPickedImage(null);
      return;
    }

    setError(null);
    const fileReader = new FileReader();
    fileReader.onload = () => {
      setPickedImage(fileReader.result as string);
    };
    fileReader.readAsDataURL(file);
  }

  function handleBlur() {
    if (!imageInput.current?.files?.length) {
      showMissingImageError();
    }
  }

  function handleInvalid(event: React.FormEvent<HTMLInputElement>) {
    event.preventDefault();
    showMissingImageError();
  }
  return (
    <div className="flex flex-col gap-2">
      <label
        htmlFor={name}
        className="block text-sm font-semibold text-[#cfa69b]"
      >
        {label}
      </label>
      <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center">
        <div
          className={`relative flex h-44 w-full shrink-0 items-center justify-center overflow-hidden rounded-lg border border-dashed bg-[#1c1614] sm:h-48 sm:w-48 ${error ? "border-[#f9572a]" : "border-[#6b5348]"}`}
        >
          {!pickedImage && (
            <p className="px-4 text-center text-sm text-[#a89288]">
              PNG or JPEG
            </p>
          )}
          {pickedImage && (
            <Image
              src={pickedImage}
              alt="The image selected by the user."
              fill
              className="object-cover"
            />
          )}
        </div>
        <div className="flex flex-col items-start gap-2">
          <input
            className="sr-only"
            type="file"
            id={name}
            accept="image/png, image/jpeg"
            name={name}
            ref={imageInput}
            onChange={handleImageChange}
            onBlur={handleBlur}
            onInvalid={handleInvalid}
            required
            aria-required="true"
            aria-invalid={error ? true : undefined}
            aria-describedby={error ? errorId : undefined}
            aria-label="Select an image"
          />
          <button
            className="rounded-full px-5 py-2.5 font-semibold text-[#ffc905] ring-1 ring-[#ffc905] transition hover:bg-[#ffc905] hover:text-[#2c1e19] focus-visible:bg-[#ffc905] focus-visible:text-[#2c1e19]"
            type="button"
            onClick={handlePickClick}
          >
            {pickedImage ? "Change photo" : "Pick a photo"}
          </button>
          <p className="m-0 text-sm text-[#a89288]">
            A clear photo helps people choose your recipe.
          </p>
        </div>
      </div>
      {error && (
        <p id={errorId} role="alert" className="m-0 text-sm font-semibold text-[#ff8f73]">
          {error}
        </p>
      )}
    </div>
  );
}
