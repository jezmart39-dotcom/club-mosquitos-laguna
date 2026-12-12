import { getAuthorizedAdminClient } from "@/lib/supabase/admin-action";
import type {
  GalleryPhoto,
  Match,
  Player,
  Profile,
  Standing,
  Subscription,
  Ticket,
} from "@/types/database";

export interface AdminSubscriberRow extends Subscription {
  subscriber_name: string;
  subscriber_email: string;
}

export interface AdminTicketBuyerRow extends Ticket {
  buyer_name: string;
  buyer_email: string;
  match_opponent: string;
  match_label: string;
}

export interface AdminKpis {
  totalSubscribers: number;
  goldCount: number;
  silverCount: number;
  standardCount: number;
  pendingRewardsCount: number;
  paidTicketsCount: number;
  paidTicketsRevenueMxn: number;
  subscriberTicketsCount: number;
}

const DEFAULT_HERO_BADGE_TEXT =
  "TEMPORADA 2026 • ESTADIO TERRITORIO SANTOS MOSQUITOS";

export interface AdminDashboardData {
  heroImageUrl: string | null;
  heroBadgeText: string;
  matches: Match[];
  standings: Standing[];
  players: Player[];
  galleryPhotos: GalleryPhoto[];
  subscribers: AdminSubscriberRow[];
  ticketBuyers: AdminTicketBuyerRow[];
  kpis: AdminKpis;
}

export async function getAdminDashboardData(): Promise<AdminDashboardData> {
  const client = await getAuthorizedAdminClient();

  if (!client) {
    return {
      heroImageUrl: null,
      heroBadgeText: DEFAULT_HERO_BADGE_TEXT,
      matches: [],
      standings: [],
      players: [],
      galleryPhotos: [],
      subscribers: [],
      ticketBuyers: [],
      kpis: {
        totalSubscribers: 0,
        goldCount: 0,
        silverCount: 0,
        standardCount: 0,
        pendingRewardsCount: 0,
        paidTicketsCount: 0,
        paidTicketsRevenueMxn: 0,
        subscriberTicketsCount: 0,
      },
    };
  }

  const [
    heroSettingRes,
    matchesRes,
    standingsRes,
    playersRes,
    galleryRes,
    subscriptionsRes,
    ticketsRes,
    profilesRes,
  ] = await Promise.all([
    client
      .from("site_settings")
      .select("key, value")
      .in("key", ["hero_image_url", "hero_badge_text"]),
    client
      .from("matches")
      .select("*")
      .order("match_date", { ascending: true }),
    client
      .from("standings")
      .select("*")
      .order("position", { ascending: true }),
    client
      .from("players")
      .select("*")
      .order("sort_order", { ascending: true })
      .order("jersey_number", { ascending: true }),
    client
      .from("gallery_photos")
      .select("*")
      .order("created_at", { ascending: false }),
    client
      .from("subscriptions")
      .select("*")
      .order("created_at", { ascending: false }),
    client
      .from("tickets")
      .select("*")
      .order("created_at", { ascending: false }),
    client.from("profiles").select("*"),
  ]);

  const matches: Match[] = matchesRes.data ?? [];
  const standings: Standing[] = standingsRes.data ?? [];
  const players: Player[] = playersRes.data ?? [];
  const galleryPhotos: GalleryPhoto[] = galleryRes.data ?? [];
  const rawSubs: Subscription[] = subscriptionsRes.data ?? [];
  const rawTickets: Ticket[] = ticketsRes.data ?? [];
  const profiles: Profile[] = profilesRes.data ?? [];

  const profileMap = new Map<string, Profile>(
    profiles.map((profile) => [profile.id, profile]),
  );
  const matchMap = new Map<string, Match>(
    matches.map((match) => [match.id, match]),
  );

  const subscribers: AdminSubscriberRow[] = rawSubs.map((sub) => {
    const profile = profileMap.get(sub.user_id);
    return {
      ...sub,
      subscriber_name:
        profile?.username?.trim() ||
        profile?.email?.split("@")[0] ||
        "Aficionado",
      subscriber_email: profile?.email || "Sin correo",
    };
  });

  const ticketBuyers: AdminTicketBuyerRow[] = rawTickets.map((ticket) => {
    const profile = ticket.user_id ? profileMap.get(ticket.user_id) : undefined;
    const match = matchMap.get(ticket.match_id);
    return {
      ...ticket,
      buyer_name:
        ticket.buyer_name?.trim() ||
        profile?.username?.trim() ||
        profile?.email?.split("@")[0] ||
        "Aficionado",
      buyer_email:
        ticket.buyer_email?.trim() || profile?.email || "Sin correo",
      match_opponent: match?.opponent || "Partido",
      match_label: match
        ? `vs ${match.opponent}`
        : "Encuentro no encontrado",
    };
  });

  const activeSubs = subscribers.filter((sub) => sub.status === "active");
  const goldCount = activeSubs.filter((s) => s.plan === "gold").length;
  const silverCount = activeSubs.filter((s) => s.plan === "silver").length;
  const standardCount = activeSubs.filter((s) => s.plan === "estandar").length;

  const pendingRewardsCount = activeSubs.filter(
    (s) =>
      (s.plan === "gold" || s.plan === "silver") && s.reward_delivered === false,
  ).length;

  const paidTickets = ticketBuyers.filter((t) => t.ticket_type === "paid");
  const paidTicketsRevenueMxn = paidTickets.reduce(
    (acc, t) => acc + Number(t.amount_paid_mxn ?? 5),
    0,
  );
  const subscriberTicketsCount = ticketBuyers.filter(
    (t) => t.ticket_type === "subscriber_free",
  ).length;

  const settingsRows = heroSettingRes.data ?? [];
  const heroImageUrl =
    settingsRows.find((r) => r.key === "hero_image_url")?.value ?? null;
  const rawBadgeText =
    settingsRows.find((r) => r.key === "hero_badge_text")?.value?.trim() ?? "";

  return {
    heroImageUrl,
    heroBadgeText: rawBadgeText || DEFAULT_HERO_BADGE_TEXT,
    matches,
    standings,
    players,
    galleryPhotos,
    subscribers,
    ticketBuyers,
    kpis: {
      totalSubscribers: activeSubs.length,
      goldCount,
      silverCount,
      standardCount,
      pendingRewardsCount,
      paidTicketsCount: paidTickets.length,
      paidTicketsRevenueMxn,
      subscriberTicketsCount,
    },
  };
}
