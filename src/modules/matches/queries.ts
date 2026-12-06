import { createClient } from "@/lib/supabase/server";
import type { Match } from "@/types/database";

export interface MatchesData {
  upcomingMatch: Match | null;
  previousMatches: Match[];
  isFallback: boolean;
}

const FALLBACK_UPCOMING_MATCH: Match = {
  id: "fallback-j15",
  matchday: 15,
  matchday_label: "JORNADA 15 • PRÓXIMO PARTIDO",
  opponent: "Troyanas",
  opponent_logo_url: null,
  is_home: true,
  stadium: "Estadio Territorio Santos Mosquitos",
  kickoff_at: "2026-12-12T20:00:00-06:00",
  status: "scheduled",
  is_featured_countdown: true,
  home_score: null,
  away_score: null,
  summary: null,
  ticket_price_mxn: 5,
  created_at: "2026-12-01T00:00:00Z",
  updated_at: "2026-12-01T00:00:00Z",
};

const FALLBACK_PREVIOUS_MATCHES: Match[] = [
  {
    id: "fallback-j14",
    matchday: 14,
    matchday_label: "JORNADA 14",
    opponent: "Águilas",
    opponent_logo_url: null,
    is_home: true,
    stadium: "Estadio Territorio Santos Mosquitos",
    kickoff_at: "2026-11-29T19:00:00-06:00",
    status: "finished",
    is_featured_countdown: false,
    home_score: 3,
    away_score: 1,
    summary:
      "Victoria sólida en casa con doblete en la segunda mitad y gran respuesta de la afición esmeralda.",
    ticket_price_mxn: 5,
    created_at: "2026-11-29T22:00:00Z",
    updated_at: "2026-11-29T22:00:00Z",
  },
  {
    id: "fallback-j13",
    matchday: 13,
    matchday_label: "JORNADA 13",
    opponent: "Toros Bravos",
    opponent_logo_url: null,
    is_home: false,
    stadium: "Estadio Municipal Norte",
    kickoff_at: "2026-11-22T18:00:00-06:00",
    status: "finished",
    is_featured_countdown: false,
    home_score: 0,
    away_score: 2,
    summary:
      "Triunfo contundente de visita manteniendo la portería en cero durante los 90 minutos.",
    ticket_price_mxn: 5,
    created_at: "2026-11-22T21:00:00Z",
    updated_at: "2026-11-22T21:00:00Z",
  },
  {
    id: "fallback-j12",
    matchday: 12,
    matchday_label: "JORNADA 12",
    opponent: "Club Norte",
    opponent_logo_url: null,
    is_home: true,
    stadium: "Estadio Territorio Santos Mosquitos",
    kickoff_at: "2026-11-15T20:00:00-06:00",
    status: "finished",
    is_featured_countdown: false,
    home_score: 2,
    away_score: 2,
    summary:
      "Empate intenso en tiempo de compensación que mantuvo al club en la pelea por el liderato.",
    ticket_price_mxn: 5,
    created_at: "2026-11-15T23:00:00Z",
    updated_at: "2026-11-15T23:00:00Z",
  },
];

export async function getMatchesData(): Promise<MatchesData> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .order("kickoff_at", { ascending: true });

    if (error || !data || data.length === 0) {
      return {
        upcomingMatch: FALLBACK_UPCOMING_MATCH,
        previousMatches: FALLBACK_PREVIOUS_MATCHES,
        isFallback: true,
      };
    }

    const scheduled = data
      .filter((match) => match.status === "scheduled")
      .sort((a, b) => {
        if (a.is_featured_countdown !== b.is_featured_countdown) {
          return a.is_featured_countdown ? -1 : 1;
        }
        return (
          new Date(a.kickoff_at).getTime() - new Date(b.kickoff_at).getTime()
        );
      });

    const finished = data
      .filter((match) => match.status === "finished")
      .sort(
        (a, b) =>
          new Date(b.kickoff_at).getTime() - new Date(a.kickoff_at).getTime(),
      );

    return {
      upcomingMatch: scheduled[0] ?? FALLBACK_UPCOMING_MATCH,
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
