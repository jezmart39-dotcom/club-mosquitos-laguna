import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { HeroSection } from "./HeroSection";

const DEFAULT_HERO_BADGE_TEXT =
  "TEMPORADA 2026 • ESTADIO TERRITORIO SANTOS MOSQUITOS";

export async function HeroSectionLoader() {
  await connection();
  let heroImageUrl: string | null = null;
  let heroBadgeText = DEFAULT_HERO_BADGE_TEXT;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("key, value")
      .in("key", ["hero_image_url", "hero_badge_text"]);

    if (error) {
      console.error("[HeroSectionLoader] site_settings query error:", error);
    }

    const rows = data ?? [];
    heroImageUrl =
      rows.find((row) => row.key === "hero_image_url")?.value ?? null;
    const customBadge =
      rows.find((row) => row.key === "hero_badge_text")?.value?.trim() ?? "";
    if (customBadge) {
      heroBadgeText = customBadge;
    }
  } catch (err) {
    console.error("[HeroSectionLoader] unexpected error:", err);
    heroImageUrl = null;
    heroBadgeText = DEFAULT_HERO_BADGE_TEXT;
  }

  return (
    <HeroSection
      heroImageUrl={heroImageUrl}
      heroBadgeText={heroBadgeText}
    />
  );
}
