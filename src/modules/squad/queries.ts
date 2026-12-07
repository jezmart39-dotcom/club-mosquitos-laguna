import { createClient } from "@/lib/supabase/server";
import type { GalleryPhoto, Player } from "@/types/database";

export interface SquadData {
  players: Player[];
  galleryPhotos: GalleryPhoto[];
  isFallback: boolean;
}

const FALLBACK_PLAYERS: Player[] = [
  { id: "p-90", name: "Montoya", jersey_number: 90, role: "player", bio: "Delantero", jersey_image_url: null, sort_order: 1, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-69", name: "Mosqueda", jersey_number: 69, role: "player", bio: "Mediocampista", jersey_image_url: null, sort_order: 2, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-18", name: "Encina", jersey_number: 18, role: "player", bio: "Defensa", jersey_image_url: null, sort_order: 3, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-15", name: "Gudiño", jersey_number: 15, role: "player", bio: "Mediocampista", jersey_image_url: null, sort_order: 4, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-125", name: "Joel", jersey_number: 125, role: "player", bio: "Extremo", jersey_image_url: null, sort_order: 5, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-5", name: "Kevin", jersey_number: 5, role: "player", bio: "Defensa Central", jersey_image_url: null, sort_order: 6, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-25", name: "Marco", jersey_number: 25, role: "player", bio: "Lateral", jersey_image_url: null, sort_order: 7, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-7", name: "Espino", jersey_number: 7, role: "player", bio: "Volante", jersey_image_url: null, sort_order: 8, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-1", name: "Adrian", jersey_number: 1, role: "player", bio: "Portero", jersey_image_url: null, sort_order: 9, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-22", name: "Eric", jersey_number: 22, role: "player", bio: "Defensa", jersey_image_url: null, sort_order: 10, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-10", name: "Leo", jersey_number: 10, role: "player", bio: "Capitán • Enganche", jersey_image_url: null, sort_order: 11, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-21a", name: "Rodrigo", jersey_number: 21, role: "player", bio: "Mediocampista", jersey_image_url: null, sort_order: 12, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-9", name: "Alex", jersey_number: 9, role: "player", bio: "Centro Delantero", jersey_image_url: null, sort_order: 13, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-11", name: "Leon", jersey_number: 11, role: "player", bio: "Extremo Izquierdo", jersey_image_url: null, sort_order: 14, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-21b", name: "Qurrz", jersey_number: 21, role: "player", bio: "Interior", jersey_image_url: null, sort_order: 15, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-3", name: "Ney", jersey_number: 3, role: "player", bio: "Lateral Izquierdo", jersey_image_url: null, sort_order: 16, created_at: "2026-12-01T00:00:00Z" },
  { id: "p-28", name: "Diego Salinas", jersey_number: 28, role: "player", bio: "Delantero", jersey_image_url: null, sort_order: 17, created_at: "2026-12-01T00:00:00Z" },
];

export async function getSquadData(): Promise<SquadData> {
  try {
    const supabase = await createClient();
    const [playersResult, galleryResult] = await Promise.all([
      supabase
        .from("players")
        .select("*")
        .order("sort_order", { ascending: true })
        .order("jersey_number", { ascending: true }),
      supabase
        .from("gallery_photos")
        .select("*")
        .order("created_at", { ascending: false }),
    ]);

    const players =
      !playersResult.error && playersResult.data && playersResult.data.length > 0
        ? playersResult.data
        : FALLBACK_PLAYERS;

    const galleryPhotos =
      !galleryResult.error && galleryResult.data ? galleryResult.data : [];

    return {
      players,
      galleryPhotos,
      isFallback:
        Boolean(playersResult.error) || !playersResult.data?.length,
    };
  } catch {
    return {
      players: FALLBACK_PLAYERS,
      galleryPhotos: [],
      isFallback: true,
    };
  }
}
