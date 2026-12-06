import { Suspense } from "react";
import { FloatingNavbar } from "@/components/layout/FloatingNavbar";
import { HeroSection } from "@/components/home/HeroSection";
import { MatchesSection } from "@/modules/matches/MatchesSection";
import { StandingsSection } from "@/modules/standings/StandingsSection";

function SectionSkeleton({ heightClass }: { heightClass: string }) {
  return (
    <div className="mx-auto w-full max-w-6xl px-4 py-16 sm:px-6 sm:py-24">
      <div
        className={`glass-card animate-pulse rounded-2xl border-[#1E5631]/30 ${heightClass}`}
      />
    </div>
  );
}

export default function HomePage() {
  return (
    <div className="relative min-h-screen">
      <FloatingNavbar />
      <main>
        <HeroSection />
        <Suspense fallback={<SectionSkeleton heightClass="h-96" />}>
          <MatchesSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton heightClass="h-80" />}>
          <StandingsSection />
        </Suspense>
      </main>
    </div>
  );
}
