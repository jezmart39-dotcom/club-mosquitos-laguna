"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminKpis } from "./AdminKpis";
import { AdminHeroModule } from "./AdminHeroModule";
import { AdminMatchesModule } from "./AdminMatchesModule";
import { AdminShell, type AdminToast } from "./AdminShell";
import { AdminSquadModule } from "./AdminSquadModule";
import { AdminStandingsModule } from "./AdminStandingsModule";
import { AdminSubscribersModule } from "./AdminSubscribersModule";
import { AdminTicketsModule } from "./AdminTicketsModule";
import type { AdminDashboardData } from "./queries";

interface AdminDashboardProps {
  adminEmail: string;
  initialData: AdminDashboardData;
}

export function AdminDashboard({
  adminEmail,
  initialData,
}: AdminDashboardProps) {
  const [toast, setToast] = useState<AdminToast | null>(null);
  const [rewardOverrides, setRewardOverrides] = useState<
    Record<string, boolean>
  >({});

  const showToast = useCallback((type: "success" | "error", text: string) => {
    setToast({ id: Date.now(), type, text });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = window.setTimeout(() => setToast(null), 3800);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const mergedSubscribers = initialData.subscribers.map((sub) => ({
    ...sub,
    reward_delivered:
      rewardOverrides[sub.id] !== undefined
        ? rewardOverrides[sub.id]
        : sub.reward_delivered,
  }));

  const pendingRewardsCount = mergedSubscribers.filter(
    (s) =>
      s.status === "active" &&
      (s.plan === "gold" || s.plan === "silver") &&
      !s.reward_delivered,
  ).length;

  const liveKpis = {
    ...initialData.kpis,
    pendingRewardsCount,
  };

  const handleRewardOptimisticChange = (
    subscriptionId: string,
    nextValue: boolean,
  ) => {
    setRewardOverrides((prev) => ({ ...prev, [subscriptionId]: nextValue }));
  };

  return (
    <AdminShell
      adminEmail={adminEmail}
      toast={toast}
      onDismissToast={() => setToast(null)}
    >
      <AdminKpis kpis={liveKpis} />
      <AdminHeroModule
        initialHeroUrl={initialData.heroImageUrl}
        initialBadgeText={initialData.heroBadgeText}
        onNotify={showToast}
      />
      <AdminMatchesModule
        matches={initialData.matches}
        onNotify={showToast}
      />
      <AdminStandingsModule
        standings={initialData.standings}
        onNotify={showToast}
      />
      <AdminSquadModule
        players={initialData.players}
        galleryPhotos={initialData.galleryPhotos}
        onNotify={showToast}
      />
      <AdminSubscribersModule
        subscribers={mergedSubscribers}
        onRewardOptimisticChange={handleRewardOptimisticChange}
        onNotify={showToast}
      />
      <AdminTicketsModule
        ticketBuyers={initialData.ticketBuyers}
        matches={initialData.matches}
      />
    </AdminShell>
  );
}
