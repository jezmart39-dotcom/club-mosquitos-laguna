import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { HeroSection } from "./HeroSection";

export async function HeroSectionLoader() {
  await connection();
  let heroImageUrl: string | null = null;

  try {
    const supabase = await createClient();
    const { data } = await supabase
      .from("site_settings")
      .select("value")
      .eq("key", "hero_image_url")
      .maybeSingle();

    heroImageUrl = data?.value ?? null;
  } catch {
    heroImageUrl = null;
  }

  return <HeroSection heroImageUrl={heroImageUrl} />;
}
