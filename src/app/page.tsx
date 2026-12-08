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
    <div className="relative flex min-h-screen flex-col">
      <FloatingNavbar />
      <main className="flex-1">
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
