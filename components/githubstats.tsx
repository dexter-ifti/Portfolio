"use client";

import { useCallback, useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { FiChevronLeft, FiChevronRight, FiRefreshCw } from "react-icons/fi";

const CACHE_KEY_PREFIX = "github-commits-v4-";
const CACHE_TTL_MS = 60 * 60 * 1000; // 1 hour

const MONTH_LABELS = [
  "Jan", "Feb", "Mar", "Apr", "May", "Jun",
  "Jul", "Aug", "Sep", "Oct", "Nov", "Dec",
];

interface ContributionDay {
  date: string;
  contributionCount: number;
}

interface ContributionWeek {
  contributionDays: ContributionDay[];
}

interface GithubStatsData {
  username: string;
  totalCommits: number;
  yearly: Record<string, number>;
  calendar: {
    startDate: string;
    endDate: string;
    totalContributions: number;
    weeks: ContributionWeek[];
  };
}

function readCache(username: string): GithubStatsData | null {
  if (typeof window === "undefined") return null;

  try {
    const raw = window.localStorage.getItem(`${CACHE_KEY_PREFIX}${username}`);
    if (!raw) return null;

    const parsed = JSON.parse(raw) as {
      value: GithubStatsData;
      timestamp: number;
    };

    if (Date.now() - parsed.timestamp > CACHE_TTL_MS) {
      window.localStorage.removeItem(`${CACHE_KEY_PREFIX}${username}`);
      return null;
    }

    return parsed.value;
  } catch {
    return null;
  }
}

function writeCache(username: string, value: GithubStatsData) {
  if (typeof window === "undefined") return;

  try {
    window.localStorage.setItem(
      `${CACHE_KEY_PREFIX}${username}`,
      JSON.stringify({ value, timestamp: Date.now() }),
    );
  } catch {
    // A disabled or full cache should not prevent displaying the fetched activity.
  }
}

const CONTRIBUTION_LEVELS = [
  "bg-neutral-200 dark:bg-neutral-800",
  "bg-amber-300 dark:bg-amber-900",
  "bg-amber-400 dark:bg-amber-700",
  "bg-amber-500 dark:bg-amber-500",
  "bg-amber-600 dark:bg-amber-300",
] as const;

const DAY_MS = 86_400_000;
const DAYS_PER_WEEK = 7;
const CELL_GAP = 3;
const MIN_CELL_SIZE = 9;
const WEEKDAY_LABELS = [
  { day: 1, label: "Mon" },
  { day: 3, label: "Wed" },
  { day: 5, label: "Fri" },
];

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  month: "short",
  day: "numeric",
  year: "numeric",
  timeZone: "UTC",
});

function levelColorClass(count: number) {
  if (count <= 0) return CONTRIBUTION_LEVELS[0];
  if (count < 3) return CONTRIBUTION_LEVELS[1];
  if (count < 6) return CONTRIBUTION_LEVELS[2];
  if (count < 10) return CONTRIBUTION_LEVELS[3];
  return CONTRIBUTION_LEVELS[4];
}

function parseDate(date: string) {
  return new Date(`${date}T00:00:00Z`);
}

function describeDay({ date, contributionCount }: ContributionDay) {
  const unit = contributionCount === 1 ? "contribution" : "contributions";
  return `${contributionCount.toLocaleString()} ${unit} on ${dateFormatter.format(parseDate(date))}`;
}

function ContributionHeatmap({ calendar }: { calendar: GithubStatsData["calendar"] }) {
  const [selectedDate, setSelectedDate] = useState<string>();
  const chart = useRef<HTMLDivElement>(null);
  const instructionsId = useId();
  const days = calendar.weeks.flatMap(({ contributionDays }) => contributionDays);
  const selectedIndex = Math.max(0, days.findIndex(({ date }) => date === selectedDate));
  const start = parseDate(calendar.startDate);
  const end = parseDate(calendar.endDate);
  // Use a Sunday start and UTC day offsets so daylight saving cannot shift a date.
  const firstWeekStart = start.getTime() - start.getUTCDay() * DAY_MS;
  const weekOf = (date: Date) => Math.floor((date.getTime() - firstWeekStart) / (DAYS_PER_WEEK * DAY_MS));
  const weekCount = weekOf(end) + 1;

  const monthLabels = [];
  const labelSpan = Math.min(2, weekCount);
  let nextLabelColumn = 2;
  for (
    let monthStart = start;
    monthStart <= end;
    monthStart = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 1))
  ) {
    // The first column is the weekday gutter. A partial month may share its
    // opening week with the next month, whose label can use a later week.
    const monthColumn = weekOf(monthStart) + 2;
    const monthEnd = new Date(Date.UTC(monthStart.getUTCFullYear(), monthStart.getUTCMonth() + 1, 0));
    const labelColumn = Math.min(Math.max(monthColumn, nextLabelColumn), weekCount + 2 - labelSpan);
    if (labelColumn < nextLabelColumn || labelColumn > weekOf(monthEnd) + 2) continue;

    monthLabels.push({
      key: monthStart.getTime(),
      label: MONTH_LABELS[monthStart.getUTCMonth()],
      column: labelColumn,
      alignEnd: labelColumn < monthColumn,
    });
    nextLabelColumn = labelColumn + labelSpan;
  }

  function selectDay(index: number, moveFocus = false) {
    const day = days[index];
    if (!day) return;

    setSelectedDate(day.date);
    const region = chart.current;
    const button = region?.querySelector<HTMLButtonElement>(`[data-day-index="${index}"]`);
    if (!region || !button) return;

    if (moveFocus) button.focus({ preventScroll: true });
    const viewport = region.getBoundingClientRect();
    const cell = button.getBoundingClientRect();
    if (cell.left < viewport.left) region.scrollLeft += cell.left - viewport.left;
    if (cell.right > viewport.right) region.scrollLeft += cell.right - viewport.right;
  }

  function navigateDays(event: KeyboardEvent<HTMLButtonElement>, index: number) {
    let nextIndex: number;
    switch (event.key) {
      case "ArrowUp":
        nextIndex = index - 1;
        break;
      case "ArrowDown":
        nextIndex = index + 1;
        break;
      case "ArrowLeft":
      case "ArrowRight": {
        const direction = event.key === "ArrowLeft" ? -1 : 1;
        const weekday = parseDate(days[index].date).getUTCDay();
        nextIndex = index + direction;
        // Keep the same weekday when moving between weeks, even with gaps.
        while (days[nextIndex] && parseDate(days[nextIndex].date).getUTCDay() !== weekday) {
          nextIndex += direction;
        }
        break;
      }
      case "Home":
        nextIndex = 0;
        break;
      case "End":
        nextIndex = days.length - 1;
        break;
      default:
        return;
    }

    event.preventDefault();
    selectDay(nextIndex, true);
  }

  const dayControlClass = "control-target inline-flex items-center justify-center rounded-md border border-neutral-300 text-neutral-700 aria-disabled:opacity-50 dark:border-neutral-700 dark:text-neutral-200";

  return (
    <>
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3 gap-y-2">
        <p role="status" className="min-w-0 text-base font-medium tabular-nums text-neutral-800 dark:text-neutral-100">
          {describeDay(days[selectedIndex])}
        </p>
        <div className="flex gap-1">
          <button
            type="button"
            aria-label="Previous contribution day"
            aria-disabled={selectedIndex === 0}
            onClick={() => selectDay(selectedIndex - 1)}
            className={dayControlClass}
          >
            <FiChevronLeft aria-hidden="true" />
          </button>
          <button
            type="button"
            aria-label="Next contribution day"
            aria-disabled={selectedIndex === days.length - 1}
            onClick={() => selectDay(selectedIndex + 1)}
            className={dayControlClass}
          >
            <FiChevronRight aria-hidden="true" />
          </button>
        </div>
      </div>
      <p id={instructionsId} className="sr-only">
        Use Up and Down to move by day, Left and Right to move by week, or Home and End to jump to the first or last date.
      </p>
      <div
        ref={chart}
        role="region"
        aria-label="Contribution calendar"
        aria-describedby={instructionsId}
        className="min-w-0 overflow-x-auto pb-1"
      >
        <div
          className="grid w-full [--weekday-width:0px] sm:[--weekday-width:27px]"
          style={{
            gap: CELL_GAP,
            minWidth: `calc(var(--weekday-width) + ${weekCount * (MIN_CELL_SIZE + CELL_GAP)}px)`,
            gridTemplateColumns: `var(--weekday-width) repeat(${weekCount}, minmax(0, 1fr))`,
            gridTemplateRows: "1rem repeat(7, 1fr)",
          }}
        >
          {monthLabels.map(({ key, label, column, alignEnd }) => (
            <span
              key={key}
              aria-hidden="true"
              style={{ gridColumn: `${column} / span ${labelSpan}`, gridRow: 1 }}
              className={`whitespace-nowrap text-[10px] leading-4 text-neutral-600 dark:text-neutral-400 ${alignEnd ? "justify-self-end" : ""}`}
            >
              {label}
            </span>
          ))}
          {WEEKDAY_LABELS.map(({ day, label }) => (
            <span
              key={day}
              aria-hidden="true"
              style={{ gridColumn: 1, gridRow: day + 2 }}
              className="hidden self-center text-[10px] leading-none text-neutral-600 dark:text-neutral-400 sm:block"
            >
              {label}
            </span>
          ))}
          {days.map((entry, index) => {
            const day = parseDate(entry.date);
            const label = describeDay(entry);
            const selected = index === selectedIndex;
            return (
              <button
                key={entry.date}
                type="button"
                aria-label={label}
                aria-pressed={selected}
                title={label}
                data-day-index={index}
                tabIndex={selected ? 0 : -1}
                onClick={() => selectDay(index)}
                onKeyDown={(event) => navigateDays(event, index)}
                style={{ gridColumn: weekOf(day) + 2, gridRow: day.getUTCDay() + 2 }}
                className={`aspect-square w-full cursor-pointer rounded-sm focus-visible:outline-offset-[-2px] aria-pressed:ring-1 aria-pressed:ring-inset aria-pressed:ring-neutral-950 dark:aria-pressed:ring-white ${levelColorClass(entry.contributionCount)}`}
              />
            );
          })}
        </div>
      </div>
    </>
  );
}

const GithubStats = ({ username }: { username: string }) => {
  const [data, setData] = useState<GithubStatsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const calendar = data?.calendar;
  const hasDays = calendar?.weeks.some(({ contributionDays }) => contributionDays.length > 0);
  const container = useRef<HTMLDivElement>(null);

  const fetchStats = useCallback(
    async (skipCache = false) => {
      setLoading(true);
      setError(null);

      if (!skipCache) {
        const cached = readCache(username);
        if (cached) {
          setData(cached);
          setLoading(false);
          return;
        }
      }

      try {
        const response = await fetch("/api/github-stats", { signal: AbortSignal.timeout(10000) });
        if (response.status === 429) {
          setError("GitHub activity is temporarily rate limited. Try again later.");
          return;
        }

        if (!response.ok) {
          throw new Error("GitHub activity request failed.");
        }

        const json: GithubStatsData = await response.json();
        setData(json);
        writeCache(username, json);
      } catch {
        setError("GitHub activity is unavailable. Try refreshing.");
      } finally {
        setLoading(false);
      }
    },
    [username],
  );

  useEffect(() => {
    const target = container.current;
    if (!target) return;
    if (!("IntersectionObserver" in window)) {
      void fetchStats();
      return;
    }

    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      void fetchStats();
    }, { rootMargin: "250px" });
    observer.observe(target);
    return () => observer.disconnect();
  }, [fetchStats]);

  return (
    <div ref={container} className="rounded-xl border border-neutral-200 dark:border-neutral-800 bg-white/70 dark:bg-neutral-900/50 p-5 shadow-sm dark:shadow-none outline-none transition-colors hover:border-neutral-300 dark:hover:border-neutral-700">
      <div className="flex items-center justify-between gap-3">
        <div role="status" className="min-w-0 text-xs font-medium text-neutral-600 dark:text-neutral-400">
          {loading ? (
            <p>Loading GitHub activity…</p>
          ) : error ? (
            <p>{error}</p>
          ) : hasDays && calendar ? (
            <p className="flex flex-wrap gap-x-2 gap-y-0.5">
              <span>
                {calendar.totalContributions.toLocaleString()}{" "}
                {calendar.totalContributions === 1 ? "contribution" : "contributions"}
              </span>
              <span>
                {dateFormatter.format(parseDate(calendar.startDate))} – {dateFormatter.format(parseDate(calendar.endDate))}
              </span>
            </p>
          ) : (
            <p>No contribution data for this period.</p>
          )}
        </div>
        <button
          type="button"
          onClick={() => fetchStats(true)}
          disabled={loading}
          aria-label="Refresh GitHub stats"
          className="control-target flex shrink-0 items-center justify-center rounded-md border border-neutral-300 dark:border-neutral-700 p-2 text-neutral-600 dark:text-neutral-300 transition-colors hover:border-neutral-400 dark:hover:border-neutral-500 hover:text-neutral-900 dark:hover:text-white disabled:cursor-not-allowed disabled:opacity-50"
        >
          <FiRefreshCw className={loading ? "motion-safe:animate-spin" : ""} aria-hidden="true" />
        </button>
      </div>

      <div className="mt-3 min-h-[204px] sm:min-h-[212px]">
        {loading ? (
          <div
            className="h-[160px] w-full rounded bg-neutral-200 motion-safe:animate-pulse dark:bg-neutral-800 sm:h-[180px]"
            aria-hidden="true"
          />
        ) : error || !hasDays || !calendar ? null : (
          <>
            <ContributionHeatmap calendar={calendar} />
            <div
              role="img"
              aria-label="Contribution intensity, from less to more"
              className="mt-2 flex items-center justify-end gap-1 text-[10px] text-neutral-600 dark:text-neutral-400"
            >
              <span>Less</span>
              {CONTRIBUTION_LEVELS.map((color) => (
                <span key={color} className={`h-[10px] w-[10px] rounded-sm ${color}`} />
              ))}
              <span>More</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
};

export default GithubStats;
