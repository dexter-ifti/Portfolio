"use client";

import Cal, { getCalApi } from "@calcom/embed-react";
import { useEffect } from "react";

export default function BookingCalendar({ calLink }: { calLink: string }) {
  useEffect(() => {
    getCalApi().then((cal) => {
      cal("ui", {
        theme: "dark",
        styles: { branding: { brandColor: "#ffffff" } },
        hideEventTypeDetails: false,
        layout: "month_view",
      });
    }).catch(() => {
      // The direct booking link remains available if the embed cannot initialize.
    });
  }, []);

  return (
    <Cal
      calLink={calLink}
      style={{ width: "100%", height: "100%", minHeight: "520px", overflow: "auto" }}
      config={{ layout: "month_view", theme: "dark" }}
    />
  );
}
