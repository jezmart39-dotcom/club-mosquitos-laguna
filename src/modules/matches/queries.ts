import { createClient } from "@/lib/supabase/server";
import type { Match } from "@/types/database";

export interface MatchesData {
  upcomingMatch: Match | null;
  previousMatches: Match[];
  isFallback: boolean;
}

const FALLBACK_UPCOMING_MATCH: Match = {
  id: "fallback-j15",
  opponent: "Troyanas",
  match_date: "2026-12-12T20:00:00-06:00",
  status: "upcoming",
  home_score: 0,
  away_score: 0,
  created_at: "2026-12-01T00:00:00Z",
};

const FALLBACK_PREVIOUS_MATCHES: Match[] = [
  {
    id: "fallback-j14",
    opponent: "Águilas",
    match_date: "2026-11-29T19:00:00-06:00",
    status: "finished",
    home_score: 3,
    away_score: 1,
    created_at: "2026-11-29T22:00:00Z",
  },
  {
    id: "fallback-j13",
    opponent: "Toros Bravos",
    match_date: "2026-11-22T18:00:00-06:00",
    status: "finished",
    home_score: 2,
    away_score: 0,
    created_at: "2026-11-22T21:00:00Z",
  },
  {
    id: "fallback-j12",
    opponent: "Club Norte",
    match_date: "2026-11-15T20:00:00-06:00",
    status: "finished",
    home_score: 2,
    away_score: 2,
    created_at: "2026-11-15T23:00:00Z",
  },
];

export async function getMatchesData(): Promise<MatchesData> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .order("match_date", { ascending: true });

    if (error || !data || data.length === 0) {
      return {
        upcomingMatch: FALLBACK_UPCOMING_MATCH,
        previousMatches: FALLBACK_PREVIOUS_MATCHES,
        isFallback: true,
      };
    }

    const upcoming = data
      .filter((match) => match.status === "upcoming")
      .sort(
        (a, b) =>
          new Date(a.match_date).getTime() - new Date(b.match_date).getTime(),
      );

    const finished = data
      .filter((match) => match.status === "finished")
      .sort(
        (a, b) =>
          new Date(b.match_date).getTime() - new Date(a.match_date).getTime(),
      );

    return {
      upcomingMatch: upcoming[0] ?? FALLBACK_UPCOMING_MATCH,
      previousMatches:
        finished.length > 0 ? finished : FALLBACK_PREVIOUS_MATCHES,
      isFallback: false,
    };
  } catch {
    return {
      upcomingMatch: FALLBACK_UPCOMING_MATCH,
      previousMatches: FALLBACK_PREVIOUS_MATCHES,
      isFallback: true,
    };
  }
}
