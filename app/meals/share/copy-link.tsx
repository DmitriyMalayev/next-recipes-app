"use client";

import { useState } from "react";

export default function CopyLink({ url }: { url: string }) {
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
    <div className="mt-4">
      <button
        type="button"
        onClick={handleCopyClick}
        className="rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] transition hover:bg-[#fd4715] hover:text-white focus-visible:bg-[#ffc905] focus-visible:text-[#2c1e19]"
      >
        Copy link
      </button>
      {message && (
        <p role="status" className="mt-3 mb-0 text-sm text-[#ddd6cb]">
          {message}
        </p>
      )}
    </div>
  );
}
