"use client";

import { useRef, useState } from "react";

export default function ShareRecipeModal({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState<string | null>(null);
  function openDialog() {
    const dialog = dialogRef.current;
    if (!dialog || dialog.open) {
      return;
    }
    setMessage(null);
    dialog.showModal();
  }

  async function handleCopyClick() {
    const copied = new URL(url, window.location.origin).href;
    try {
      if (!navigator.clipboard?.writeText) {
        throw new Error("Clipboard is unavailable");
      }
      await navigator.clipboard.writeText(copied);
      setMessage("Copied");
    } catch {
      setMessage("Could not copy the link.");
    }
  }

  return (
    <>
      <button
        type="button"
        onClick={openDialog}
        className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-4 py-2 font-bold text-white transition hover:from-[#fd4715] hover:to-[#f9b241] hover:shadow-[0_0_12px_rgba(242,100,18,0.8)]"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
          className="size-4"
        >
          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <polyline points="16 6 12 2 8 6" />
          <line x1="12" x2="12" y1="2" y2="15" />
        </svg>
        Share
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="share-title"
        onClose={() => {
          setMessage(null);
        }}
        className="m-auto h-fit w-[min(100%-2rem,28rem)] rounded-lg border-0 bg-linear-to-r from-[#2c1e19] to-[#25200f] p-6 text-[#ddd6cb] shadow-[0_0_24px_rgba(0,0,0,0.45)] backdrop:bg-black/60"
      >
        <div className="flex items-start justify-between gap-4">
          <h2
            id="share-title"
            className="m-0 font-display text-2xl font-bold text-white"
          >
            Share {title}
          </h2>
          <button
            type="button"
            aria-label="Close"
            onClick={() => {
              dialogRef.current?.close();
              setMessage(null);
            }}
            className="cursor-pointer rounded-full p-1 text-[#cfa69b] transition hover:text-white"
          >
            <svg
              xmlns="http://www.w3.org/2000/svg"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
              className="size-5"
            >
              <path d="M18 6 6 18" />
              <path d="m6 6 12 12" />
            </svg>
          </button>
        </div>
        <p className="m-0 mt-4 text-sm leading-relaxed break-all text-[#cfa69b]">
          {url}
        </p>
        <button
          type="button"
          onClick={handleCopyClick}
          className="mt-6 cursor-pointer rounded-lg bg-linear-to-r from-[#f9572a] to-[#ff9b05] px-4 py-2 font-bold text-white transition hover:from-[#fd4715] hover:to-[#f9b241]"
        >
          Copy link
        </button>
        {message && (
          <p role="status" className="m-0 mt-3 text-sm text-[#ffc905]">
            {message}
          </p>
        )}
      </dialog>
    </>
  );
}
