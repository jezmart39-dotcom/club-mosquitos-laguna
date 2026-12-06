import { createClient } from "@/lib/supabase/server";
import type { Match } from "@/types/database";

const FALLBACK_TICKET_MATCHES: Match[] = [
  {
    id: "ticket-j15",
    matchday: 15,
    matchday_label: "PARTIDO ACTUAL • J15",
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
  },
  {
    id: "ticket-j16",
    matchday: 16,
    matchday_label: "JORNADA 16",
    opponent: "Lobos del Desierto",
    opponent_logo_url: null,
    is_home: true,
    stadium: "Estadio Territorio Santos Mosquitos",
    kickoff_at: "2026-12-19T19:00:00-06:00",
    status: "scheduled",
    is_featured_countdown: false,
    home_score: null,
    away_score: null,
    summary: null,
    ticket_price_mxn: 5,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "ticket-j17",
    matchday: 17,
    matchday_label: "JORNADA 17",
    opponent: "Águilas Doradas",
    opponent_logo_url: null,
    is_home: true,
    stadium: "Estadio Territorio Santos Mosquitos",
    kickoff_at: "2026-12-26T21:00:00-06:00",
    status: "scheduled",
    is_featured_countdown: false,
    home_score: null,
    away_score: null,
    summary: null,
    ticket_price_mxn: 5,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "ticket-j18",
    matchday: 18,
    matchday_label: "LIGUILLA CUARTOS",
    opponent: "Guerreros del Norte",
    opponent_logo_url: null,
    is_home: true,
    stadium: "Estadio Territorio Santos Mosquitos",
    kickoff_at: "2027-01-02T20:30:00-06:00",
    status: "scheduled",
    is_featured_countdown: false,
    home_score: null,
    away_score: null,
    summary: null,
    ticket_price_mxn: 5,
    created_at: "2026-12-01T00:00:00Z",
    updated_at: "2026-12-01T00:00:00Z",
  },
];

export async function getUpcomingTicketMatches(): Promise<Match[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .eq("status", "scheduled")
      .order("kickoff_at", { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_TICKET_MATCHES;
    }

    return data;
  } catch {
    return FALLBACK_TICKET_MATCHES;
  }
}
