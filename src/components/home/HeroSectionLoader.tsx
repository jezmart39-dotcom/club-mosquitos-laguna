import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { HeroSection } from "./HeroSection";

export async function HeroSectionLoader() {
  await connection();
  let heroImageUrl: string | null = null;

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "hero_image_url")
      .maybeSingle();

    if (error) {
      console.error("[HeroSectionLoader] site_settings query error:", error);
    }

    heroImageUrl = data?.value ?? null;
  } catch (err) {
    console.error("[HeroSectionLoader] unexpected error:", err);
    heroImageUrl = null;
  }

  return <HeroSection heroImageUrl={heroImageUrl} />;
}
