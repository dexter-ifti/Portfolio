"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { FiCalendar, FiChevronDown } from "react-icons/fi";

const BookingCalendar = dynamic(() => import("./BookingCalendar"), {
  ssr: false,
  loading: () => <p role="status" className="px-4 py-3 text-sm text-gray-400">Loading calendar…</p>,
});

interface CalEmbedProps {
  calLink?: string;
  title?: string;
  description?: string;
}

export default function CalEmbed({
  calLink = process.env.NEXT_PUBLIC_CAL_LINK || "dexter-ifti",
  title = "Schedule a chat",
  description = "Book a call to discuss job opportunities, software projects, technical challenges, or ways to collaborate.",
}: CalEmbedProps) {
  const [isOpen, setIsOpen] = useState(false);
  const bookingUrl = `https://cal.com/${calLink}`;

  useEffect(() => {
    function openFromHash() {
      if (window.location.hash === "#schedule") setIsOpen(true);
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    return () => window.removeEventListener("hashchange", openFromHash);
  }, []);

  return (
    <section className="mt-10 border-t border-white/10 pt-8" id="schedule" aria-labelledby="schedule-heading">
      <div className="rounded-xl border border-white/10 bg-neutral-900/40 p-4 sm:p-5">
        <div className="flex items-start gap-3.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-gray-200">
            <FiCalendar aria-hidden="true" className="h-4 w-4" />
          </span>
          <div className="min-w-0 flex-1">
            <h2 id="schedule-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h2>
            <p className="mt-1.5 max-w-[55ch] text-sm leading-6 text-gray-400">{description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-4 text-sm">
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls="cal-embed-content"
                onClick={() => setIsOpen((open) => !open)}
                className="inline-flex items-center gap-1.5 rounded-md border border-white/10 px-3 py-2 text-gray-300 hover:underline"
              >
                {isOpen ? "Hide calendar" : "Open calendar"}
                <FiChevronDown aria-hidden="true" className={isOpen ? "rotate-180" : undefined} />
              </button>
              <a href={bookingUrl} className="text-gray-400 underline underline-offset-4">Book on Cal.com</a>
            </div>
          </div>
        </div>
        <div id="cal-embed-content" hidden={!isOpen}>
          {isOpen && (
            <div className="mt-5 min-h-[520px] overflow-hidden rounded-lg border border-white/10">
              <BookingCalendar calLink={calLink} />
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
