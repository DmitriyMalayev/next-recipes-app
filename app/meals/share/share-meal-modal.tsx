"use client";

import { useRef, useState } from "react";

export default function ShareMealModal({
  url,
  title,
}: {
  url: string;
  title: string;
}) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [message, setMessage] = useState<string | null>(null);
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
        onClick={() => dialogRef.current?.showModal()}
        aria-label="Share this meal"
      >
        <svg
          xmlns="http://www.w3.org/2000/svg"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-share"
        >
          <path d="M4 12v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8" />
          <polyline points="16 6 12 2 8 6" />
          <line x1="12" x2="12" y1="2" y2="15" />
        </svg>
      </button>
      <dialog
        ref={dialogRef}
        aria-labelledby="share-title"
        onClose={() => {
          setMessage(null);
        }}
      >
        <h2 id="share-title">Share {title}</h2>
        <p>{url}</p>
        <button
          type="button"
          onClick={handleCopyClick}
          aria-label="Copy link"
          aria-describedby="share-title"
        >
          Copy link
        </button>
        {message && <p role="status">{message}</p>}
        <button
          type="button"
          aria-label="Close"
          onClick={() => {
            dialogRef.current?.close();
            setMessage(null);
          }}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="24"
            height="24"
            viewBox="0 0 24 24"
            fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="lucide lucide-x"
          >
            <path d="M18 6 6 18" />
            <path d="m6 6 12 12" />
          </svg>
        </button>
      </dialog>
    </>
  );
}
