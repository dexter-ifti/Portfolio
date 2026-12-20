"use client";

import { useState } from "react";

export default function ResumePreview({ src }: { src: string }) {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <details
      className="mb-6 hidden rounded-xl border border-white/10 bg-neutral-900/60 p-4 sm:block"
      onToggle={(event) => setIsOpen(event.currentTarget.open)}
    >
      <summary className="control-target w-fit cursor-pointer rounded px-2 py-3 text-sm font-medium text-gray-300">
        Preview PDF on this page
      </summary>
      <noscript>
        <p className="mt-3 px-2 text-sm text-gray-300"><a href={src} className="underline">Open the resume PDF</a></p>
      </noscript>
      {isOpen && (
        <div className="mt-3 aspect-[8.5/11] w-full overflow-hidden rounded-lg bg-neutral-950">
          <iframe src={src} className="h-full w-full" title="Taha Iftikhar’s resume PDF" />
        </div>
      )}
    </details>
  );
}
