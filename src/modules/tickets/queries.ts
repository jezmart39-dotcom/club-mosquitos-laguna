import { createClient } from "@/lib/supabase/server";
import type { Match } from "@/types/database";

const FALLBACK_TICKET_MATCHES: Match[] = [
  {
    id: "ticket-j15",
    opponent: "Troyanas",
    match_date: "2026-12-12T20:00:00-06:00",
    status: "upcoming",
    home_score: 0,
    away_score: 0,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "ticket-j16",
    opponent: "Lobos del Desierto",
    match_date: "2026-12-19T19:00:00-06:00",
    status: "upcoming",
    home_score: 0,
    away_score: 0,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "ticket-j17",
    opponent: "Águilas Doradas",
    match_date: "2026-12-26T21:00:00-06:00",
    status: "upcoming",
    home_score: 0,
    away_score: 0,
    created_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "ticket-j18",
    opponent: "Guerreros del Norte",
    match_date: "2027-01-02T20:30:00-06:00",
    status: "upcoming",
    home_score: 0,
    away_score: 0,
    created_at: "2026-12-01T00:00:00Z",
  },
];

export async function getUpcomingTicketMatches(): Promise<Match[]> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("matches")
      .select("*")
      .eq("status", "upcoming")
      .order("match_date", { ascending: true });

    if (error || !data || data.length === 0) {
      return FALLBACK_TICKET_MATCHES;
    }

    return data;
  } catch {
    return FALLBACK_TICKET_MATCHES;
  }
}
