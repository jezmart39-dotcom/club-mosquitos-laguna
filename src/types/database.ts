export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export type MatchStatus = "scheduled" | "finished";

export type SubscriptionTier = "gold" | "silver" | "standard";

export type BillingInterval = "monthly" | "semiannual";

export type SubscriptionStatus =
  | "active"
  | "canceled"
  | "past_due"
  | "expired";

export type TicketClaimType = "paid" | "subscriber_free";

export interface Profile {
  id: string;
  email: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export interface Match {
  id: string;
  matchday: number | null;
  matchday_label: string | null;
  opponent: string;
  opponent_logo_url: string | null;
  is_home: boolean;
  stadium: string;
  kickoff_at: string;
  status: MatchStatus;
  is_featured_countdown: boolean;
  home_score: number | null;
  away_score: number | null;
  summary: string | null;
  ticket_price_mxn: number;
  created_at: string;
  updated_at: string;
}

export interface Standing {
  id: string;
  position: number;
  team_name: string;
  is_our_club: boolean;
  goals_for: number;
  points: number;
  wins: number;
  draws: number;
  losses: number;
  updated_at: string;
}

export interface Player {
  id: string;
  name: string;
  jersey_number: number;
  position: string | null;
  jersey_image_url: string | null;
  is_active: boolean;
  sort_order: number;
  created_at: string;
}

export interface GalleryPhoto {
  id: string;
  image_url: string;
  caption: string | null;
  sort_order: number;
  created_at: string;
}

export interface Subscription {
  id: string;
  user_id: string;
  tier: SubscriptionTier;
  billing_interval: BillingInterval;
  status: SubscriptionStatus;
  cancel_at_period_end: boolean;
  current_period_end: string | null;
  stripe_customer_id: string | null;
  stripe_subscription_id: string | null;
  reward_delivered: boolean;
  reward_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface Ticket {
  id: string;
  user_id: string;
  match_id: string;
  ticket_code: string;
  zone: string;
  claim_type: TicketClaimType;
  amount_paid_mxn: number;
  stripe_payment_intent_id: string | null;
  qr_payload: string;
  purchased_at: string;
}

type TableRow<T> = { [K in keyof T]: T[K] };

export interface Database {
  public: {
    Tables: {
      profiles: {
        Row: TableRow<Profile>;
        Insert: {
          id: string;
          email: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          full_name?: string | null;
          avatar_url?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      matches: {
        Row: TableRow<Match>;
        Insert: {
          id?: string;
          matchday?: number | null;
          matchday_label?: string | null;
          opponent: string;
          opponent_logo_url?: string | null;
          is_home?: boolean;
          stadium?: string;
          kickoff_at: string;
          status?: MatchStatus;
          is_featured_countdown?: boolean;
          home_score?: number | null;
          away_score?: number | null;
          summary?: string | null;
          ticket_price_mxn?: number;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          matchday?: number | null;
          matchday_label?: string | null;
          opponent?: string;
          opponent_logo_url?: string | null;
          is_home?: boolean;
          stadium?: string;
          kickoff_at?: string;
          status?: MatchStatus;
          is_featured_countdown?: boolean;
          home_score?: number | null;
          away_score?: number | null;
          summary?: string | null;
          ticket_price_mxn?: number;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      standings: {
        Row: TableRow<Standing>;
        Insert: {
          id?: string;
          position: number;
          team_name: string;
          is_our_club?: boolean;
          goals_for?: number;
          points?: number;
          wins?: number;
          draws?: number;
          losses?: number;
          updated_at?: string;
        };
        Update: {
          id?: string;
          position?: number;
          team_name?: string;
          is_our_club?: boolean;
          goals_for?: number;
          points?: number;
          wins?: number;
          draws?: number;
          losses?: number;
          updated_at?: string;
        };
        Relationships: [];
      };
      players: {
        Row: TableRow<Player>;
        Insert: {
          id?: string;
          name: string;
          jersey_number: number;
          position?: string | null;
          jersey_image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          name?: string;
          jersey_number?: number;
          position?: string | null;
          jersey_image_url?: string | null;
          is_active?: boolean;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      gallery_photos: {
        Row: TableRow<GalleryPhoto>;
        Insert: {
          id?: string;
          image_url: string;
          caption?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          image_url?: string;
          caption?: string | null;
          sort_order?: number;
          created_at?: string;
        };
        Relationships: [];
      };
      subscriptions: {
        Row: TableRow<Subscription>;
        Insert: {
          id?: string;
          user_id: string;
          tier: SubscriptionTier;
          billing_interval: BillingInterval;
          status?: SubscriptionStatus;
          cancel_at_period_end?: boolean;
          current_period_end?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          reward_delivered?: boolean;
          reward_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          tier?: SubscriptionTier;
          billing_interval?: BillingInterval;
          status?: SubscriptionStatus;
          cancel_at_period_end?: boolean;
          current_period_end?: string | null;
          stripe_customer_id?: string | null;
          stripe_subscription_id?: string | null;
          reward_delivered?: boolean;
          reward_notes?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "subscriptions_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
        ];
      };
      tickets: {
        Row: TableRow<Ticket>;
        Insert: {
          id?: string;
          user_id: string;
          match_id: string;
          ticket_code: string;
          zone?: string;
          claim_type?: TicketClaimType;
          amount_paid_mxn?: number;
          stripe_payment_intent_id?: string | null;
          qr_payload: string;
          purchased_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          match_id?: string;
          ticket_code?: string;
          zone?: string;
          claim_type?: TicketClaimType;
          amount_paid_mxn?: number;
          stripe_payment_intent_id?: string | null;
          qr_payload?: string;
          purchased_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "tickets_user_id_fkey";
            columns: ["user_id"];
            isOneToOne: false;
            referencedRelation: "profiles";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "tickets_match_id_fkey";
            columns: ["match_id"];
            isOneToOne: false;
            referencedRelation: "matches";
            referencedColumns: ["id"];
          },
        ];
      };
    };
    Views: Record<string, never>;
    Functions: {
      is_admin: {
        Args: Record<string, never>;
        Returns: boolean;
      };
    };
    Enums: {
      match_status: MatchStatus;
      subscription_tier: SubscriptionTier;
      billing_interval: BillingInterval;
      subscription_status: SubscriptionStatus;
      ticket_claim_type: TicketClaimType;
    };
    CompositeTypes: Record<string, never>;
  };
}
