import { NextResponse } from "next/server";

// Cache the response for an hour so we don't hammer GitHub's API on every
// page load. This also means the GITHUB_TOKEN never has to leave the server.
export const revalidate = 3600;

interface ContributionsCollection {
  totalCommitContributions: number;
  restrictedContributionsCount: number;
}

interface GitHubResponse {
  errors?: { message: string; type?: string }[];
}

interface GraphQLResponse extends GitHubResponse {
  data?: {
    user?: {
      contributionsCollection: ContributionsCollection;
    } | null;
  };
}

interface ContributionDay {
  date: string;
  contributionCount: number;
  weekday: number;
}

interface ContributionWeek {
  contributionDays: ContributionDay[];
}

interface CalendarGraphQLResponse extends GitHubResponse {
  data?: {
    user?: {
      contributionsCollection: {
        contributionCalendar: {
          weeks: ContributionWeek[];
        };
      };
    } | null;
  };
}

const START_YEAR = 2020;
const CALENDAR_MONTHS = 8;

class GitHubRateLimitError extends Error {}

async function readGitHubResponse<T extends GitHubResponse>(response: Response): Promise<T> {
  if (
    response.status === 429 ||
    (response.status === 403 &&
      (response.headers.get("x-ratelimit-remaining") === "0" || response.headers.has("retry-after")))
  ) {
    throw new GitHubRateLimitError("GitHub API rate limit reached.");
  }

  if (!response.ok) {
    throw new Error(`GitHub API responded with status ${response.status}`);
  }

  const json: T = await response.json();
  if (json.errors?.some(({ type }) => type === "RATE_LIMITED")) {
    throw new GitHubRateLimitError("GitHub API rate limit reached.");
  }
  if (json.errors?.length) {
    throw new Error(json.errors[0].message);
  }

  return json;
}

async function fetchYearCommits(username: string, token: string, year: number) {
  const query = `
    query ($username: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $username) {
        contributionsCollection(from: $from, to: $to) {
          totalCommitContributions
          restrictedContributionsCount
        }
      }
    }
  `;

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      variables: {
        username,
        from: `${year}-01-01T00:00:00Z`,
        to: `${year}-12-31T23:59:59Z`,
      },
    }),
    next: { revalidate: 3600 },
  });

  const json = await readGitHubResponse<GraphQLResponse>(response);

  const collection = json.data?.user?.contributionsCollection;

  return (
    (collection?.totalCommitContributions ?? 0) +
    (collection?.restrictedContributionsCount ?? 0)
  );
}

async function fetchContributionCalendar(username: string, token: string) {
  const to = new Date();
  const year = to.getUTCFullYear();
  const month = to.getUTCMonth() - CALENDAR_MONTHS;
  const lastDayOfStartMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();
  const from = new Date(Date.UTC(year, month, Math.min(to.getUTCDate(), lastDayOfStartMonth)));
  const startDate = from.toISOString().slice(0, 10);
  const endDate = to.toISOString().slice(0, 10);

  const query = `
    query ($username: String!, $from: DateTime!, $to: DateTime!) {
      user(login: $username) {
        contributionsCollection(from: $from, to: $to) {
          contributionCalendar {
            weeks {
              contributionDays {
                date
                contributionCount
                weekday
              }
            }
          }
        }
      }
    }
  `;

  const response = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      query,
      variables: {
        username,
        from: from.toISOString(),
        to: to.toISOString(),
      },
    }),
    next: { revalidate: 3600 },
  });

  const json = await readGitHubResponse<CalendarGraphQLResponse>(response);

  const calendar = json.data?.user?.contributionsCollection.contributionCalendar;
  if (!calendar) {
    throw new Error("GitHub did not return a contribution calendar.");
  }

  const weeks = calendar.weeks
    .map(({ contributionDays }) => ({
      contributionDays: contributionDays.filter(({ date }) => date >= startDate && date <= endDate),
    }))
    .filter(({ contributionDays }) => contributionDays.length > 0);
  const totalContributions = weeks
    .flatMap(({ contributionDays }) => contributionDays)
    .reduce((total, { contributionCount }) => total + contributionCount, 0);

  return { startDate, endDate, totalContributions, weeks };
}

export async function GET() {
  const token = process.env.GITHUB_TOKEN;
  const username = process.env.GITHUB_USERNAME || "dexter-ifti";

  if (!token) {
    return NextResponse.json(
      { error: "GitHub token is not configured on the server." },
      { status: 500 },
    );
  }

  try {
    const currentYear = new Date().getUTCFullYear();
    const years = Array.from(
      { length: currentYear - START_YEAR + 1 },
      (_, i) => START_YEAR + i,
    );

    const [yearlyCounts, calendar] = await Promise.all([
      Promise.all(years.map((year) => fetchYearCommits(username, token, year))),
      fetchContributionCalendar(username, token),
    ]);

    const yearly = years.reduce<Record<number, number>>((acc, year, i) => {
      acc[year] = yearlyCounts[i];
      return acc;
    }, {});

    const totalCommits = yearlyCounts.reduce((sum, count) => sum + count, 0);

    return NextResponse.json({ username, totalCommits, yearly, calendar });
  } catch (error) {
    if (error instanceof GitHubRateLimitError) {
      return NextResponse.json({ error: error.message }, { status: 429 });
    }

    console.error("Error fetching GitHub commits:", error);
    return NextResponse.json(
      {
        error: "GitHub activity is temporarily unavailable.",
      },
      { status: 502 },
    );
  }
}
