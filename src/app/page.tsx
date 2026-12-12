import { Suspense } from "react";
import { FloatingNavbar } from "@/components/layout/FloatingNavbar";
import { Footer } from "@/components/layout/Footer";
import { HeroSection } from "@/components/home/HeroSection";
import { HeroSectionLoader } from "@/components/home/HeroSectionLoader";
import { CheckoutSuccessModal } from "@/components/payments/CheckoutSuccessModal";
import { MatchesSection } from "@/modules/matches/MatchesSection";
import { StandingsSection } from "@/modules/standings/StandingsSection";
import { SquadSection } from "@/modules/squad/SquadSection";
import { SubscriptionsBoard } from "@/modules/subscriptions/SubscriptionsBoard";
import { TicketsSection } from "@/modules/tickets/TicketsSection";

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
    <div className="relative flex min-h-screen flex-col overflow-x-clip">
      {/* Single continuous fixed ambient canvas behind everything (zero tiling or section seams) */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 -z-20 bg-[#040B07]"
        style={{
          backgroundImage:
            "radial-gradient(ellipse 75% 50% at 50% -10%, rgba(0, 168, 79, 0.16) 0%, transparent 72%), radial-gradient(circle at 12% 38%, rgba(22, 163, 74, 0.08) 0%, transparent 45%), radial-gradient(circle at 88% 72%, rgba(15, 34, 24, 0.65) 0%, transparent 52%)",
          backgroundRepeat: "no-repeat",
        }}
      />
      <FloatingNavbar />
      <main className="relative z-0 flex-1 bg-transparent">
        <Suspense fallback={<HeroSection heroImageUrl={null} />}>
          <HeroSectionLoader />
        </Suspense>
        <Suspense fallback={<SectionSkeleton heightClass="h-96" />}>
          <MatchesSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton heightClass="h-80" />}>
          <StandingsSection />
        </Suspense>
        <Suspense fallback={<SectionSkeleton heightClass="h-96" />}>
          <SquadSection />
        </Suspense>
        <SubscriptionsBoard />
        <Suspense fallback={<SectionSkeleton heightClass="h-96" />}>
          <TicketsSection />
        </Suspense>
      </main>
      <Suspense fallback={null}>
        <CheckoutSuccessModal />
      </Suspense>
      <Footer />
    </div>
  );
}
