"use client";

import { useEffect } from "react";

export default function ErrorBoundary({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error("[Shrimad Ramayana GPT UI Error]", error);
  }, [error]);

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md w-full rounded-xl border border-[#e6d5b8] bg-[#fffaf0] p-6 text-center shadow-sm">
        <h2 className="text-lg font-semibold text-[#5a2d0c] mb-2">
          Something went wrong
        </h2>
        <p className="text-sm text-[#6b5344] mb-4">
          An unexpected display error occurred. Your saved bookmarks and chat history remain safe.
        </p>
        <button
          onClick={() => reset()}
          className="px-4 py-2 rounded-lg bg-[#8b3a0e] text-white text-sm font-medium hover:bg-[#6e2d0b] transition-colors"
        >
          Try Again
        </button>
      </div>
    </div>
  );
}
