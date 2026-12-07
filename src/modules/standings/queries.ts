import { createClient } from "@/lib/supabase/server";
import type { Standing } from "@/types/database";

export interface StandingsData {
  standings: Standing[];
  ourClub: Standing | null;
  isFallback: boolean;
}

const FALLBACK_STANDINGS: Standing[] = [
  {
    id: "standing-1",
    position: 1,
    team_name: "Guerreros del Norte",
    is_our_team: false,
    goals_for: 34,
    points: 38,
    wins: 12,
    draws: 2,
    losses: 2,
    logo_url: null,
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "standing-2",
    position: 2,
    team_name: "Club Mosquitos Laguna",
    is_our_team: true,
    goals_for: 31,
    points: 36,
    wins: 11,
    draws: 3,
    losses: 2,
    logo_url: null,
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "standing-3",
    position: 3,
    team_name: "Lobos del Desierto",
    is_our_team: false,
    goals_for: 28,
    points: 33,
    wins: 10,
    draws: 3,
    losses: 3,
    logo_url: null,
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "standing-4",
    position: 4,
    team_name: "Águilas Doradas",
    is_our_team: false,
    goals_for: 25,
    points: 29,
    wins: 9,
    draws: 2,
    losses: 5,
    logo_url: null,
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "standing-5",
    position: 5,
    team_name: "Toros Bravos FC",
    is_our_team: false,
    goals_for: 22,
    points: 24,
    wins: 7,
    draws: 3,
    losses: 6,
    logo_url: null,
    updated_at: "2026-12-01T00:00:00Z",
  },
  {
    id: "standing-6",
    position: 6,
    team_name: "Club Norte",
    is_our_team: false,
    goals_for: 19,
    points: 21,
    wins: 6,
    draws: 3,
    losses: 7,
    logo_url: null,
    updated_at: "2026-12-01T00:00:00Z",
  },
];

export async function getStandingsData(): Promise<StandingsData> {
  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("standings")
      .select("*")
      .order("position", { ascending: true });

    if (error || !data || data.length === 0) {
      return {
        standings: FALLBACK_STANDINGS,
        ourClub:
          FALLBACK_STANDINGS.find((team) => team.is_our_team) ??
          FALLBACK_STANDINGS[0],
        isFallback: true,
      };
    }

    const ourClub = data.find((team) => team.is_our_team) ?? data[0] ?? null;

    return {
      standings: data,
      ourClub,
      isFallback: false,
    };
  } catch {
    return {
      standings: FALLBACK_STANDINGS,
      ourClub:
        FALLBACK_STANDINGS.find((team) => team.is_our_team) ??
        FALLBACK_STANDINGS[0],
      isFallback: true,
    };
  }
}
