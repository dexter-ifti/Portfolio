"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { FiArrowUpRight, FiCalendar, FiChevronDown } from "react-icons/fi";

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

    function openFromLink(event: MouseEvent) {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      if (event.target instanceof Element && event.target.closest('a[href="#schedule"]')) {
        setIsOpen(true);
      }
    }

    openFromHash();
    window.addEventListener("hashchange", openFromHash);
    document.addEventListener("click", openFromLink);
    return () => {
      window.removeEventListener("hashchange", openFromHash);
      document.removeEventListener("click", openFromLink);
    };
  }, []);

  return (
    <section className="mt-10 border-t border-white/10 pt-8" id="schedule" aria-labelledby="schedule-heading">
      <div className="rounded-xl border border-white/10 bg-neutral-900/40 p-4 sm:p-5">
        <div className="flex flex-wrap items-start gap-3.5">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-md border border-white/10 bg-white/[0.04] text-gray-200">
            <FiCalendar aria-hidden="true" className="h-4 w-4" />
          </span>
          <div className="min-w-[min(100%,12rem)] flex-1">
            <h2 id="schedule-heading" className="text-xl font-bold tracking-tight text-white sm:text-2xl">{title}</h2>
            <p className="mt-1.5 max-w-[55ch] text-base leading-6 text-gray-400">{description}</p>
            <div className="mt-3 flex flex-wrap items-center gap-2 text-sm">
              <a
                href={bookingUrl}
                className="control-target inline-flex w-full items-center justify-center gap-2 rounded-md bg-neutral-900 px-3 py-2 text-center font-semibold text-neutral-50 transition-colors hover:bg-neutral-800 dark:bg-neutral-100 dark:text-neutral-950 dark:hover:bg-white sm:w-auto"
              >
                Book on Cal.com
                <FiArrowUpRight aria-hidden="true" className="shrink-0" />
              </a>
              <button
                type="button"
                aria-expanded={isOpen}
                aria-controls="cal-embed-content"
                onClick={() => setIsOpen((open) => !open)}
                className="control-target inline-flex items-center gap-1.5 rounded-md border border-white/10 px-3 py-2 text-gray-300 hover:underline"
              >
                {isOpen ? "Hide calendar" : "Open calendar"}
                <FiChevronDown aria-hidden="true" className={isOpen ? "rotate-180" : undefined} />
              </button>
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
