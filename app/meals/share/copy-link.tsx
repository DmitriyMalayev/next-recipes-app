"use client";

export default function CopyLink({ url }: { url: string }) {
  const handleCopyClick = () => {
    const copied = new URL(url, window.location.origin).href;
    navigator.clipboard.writeText(copied);
  };
  return (
    <button
      type="button"
      onClick={handleCopyClick}
      className="rounded-full bg-[#f9572a] px-5 py-2.5 font-semibold text-[#ffc905] transition hover:bg-[#fd4715] hover:text-white focus-visible:bg-[#ffc905] focus-visible:text-[#2c1e19]"
    >
      Copy link
    </button>
  );
}
