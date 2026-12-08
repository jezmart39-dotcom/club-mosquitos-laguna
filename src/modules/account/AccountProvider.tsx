"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { createClient } from "@/lib/supabase/client";
import type { Profile, Subscription } from "@/types/database";
import { AccountModal } from "./AccountModal";

export interface AccountUser {
  id: string;
  email: string;
}

interface AccountContextValue {
  user: AccountUser | null;
  profile: Profile | null;
  subscription: Subscription | null;
  isAdmin: boolean;
  loading: boolean;
  modalOpen: boolean;
  authNotice: string | null;
  openAccountModal: (notice?: string) => void;
  closeAccountModal: () => void;
  refreshAccount: () => Promise<void>;
  setAccountState: (next: {
    profile?: Profile | null;
    subscription?: Subscription | null;
  }) => void;
  signOut: () => Promise<void>;
}

const AccountContext = createContext<AccountContextValue>({
  user: null,
  profile: null,
  subscription: null,
  isAdmin: false,
  loading: true,
  modalOpen: false,
  authNotice: null,
  openAccountModal: () => {},
  closeAccountModal: () => {},
  refreshAccount: async () => {},
  setAccountState: () => {},
  signOut: async () => {},
});

export function useAccount() {
  return useContext(AccountContext);
}

export function AccountProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<AccountUser | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [authNotice, setAuthNotice] = useState<string | null>(null);
  const inFlightRefreshRef = useRef<Promise<void> | null>(null);

  const refreshAccount = useCallback(async () => {
    if (inFlightRefreshRef.current) {
      return inFlightRefreshRef.current;
    }

    const requestPromise = (async () => {
      try {
        const response = await fetch("/api/account/profile", {
          cache: "no-store",
        });
        if (!response.ok) return;
        const data = await response.json();
        setUser(data.user ?? null);
        setProfile(data.profile ?? null);
        setSubscription(data.subscription ?? null);
        setIsAdmin(Boolean(data.isAdmin));
      } catch {
        // Keep graceful unauthenticated state when Supabase is unavailable.
      } finally {
        setLoading(false);
        inFlightRefreshRef.current = null;
      }
    })();

    inFlightRefreshRef.current = requestPromise;
    return requestPromise;
  }, []);

  useEffect(() => {
    void refreshAccount();

    const handleProfileUpdated = () => {
      void refreshAccount();
    };
    window.addEventListener("profile-updated", handleProfileUpdated);

    let unsubscribe: (() => void) | undefined;
    try {
      const supabase = createClient();
      const {
        data: { subscription: authSubscription },
      } = supabase.auth.onAuthStateChange((event) => {
        if (event === "INITIAL_SESSION") {
          return;
        }
        void refreshAccount();
      });
      unsubscribe = () => authSubscription.unsubscribe();
    } catch {
      unsubscribe = undefined;
    }

    return () => {
      window.removeEventListener("profile-updated", handleProfileUpdated);
      unsubscribe?.();
    };
  }, [refreshAccount]);

  const openAccountModal = useCallback((notice?: string) => {
    setAuthNotice(notice ?? null);
    setModalOpen(true);
  }, []);

  const closeAccountModal = useCallback(() => {
    setModalOpen(false);
    setAuthNotice(null);
  }, []);

  const setAccountState = useCallback(
    (next: { profile?: Profile | null; subscription?: Subscription | null }) => {
      if (next.profile !== undefined) setProfile(next.profile);
      if (next.subscription !== undefined) setSubscription(next.subscription);
    },
    [],
  );

  const signOut = useCallback(async () => {
    try {
      const supabase = createClient();
      await supabase.auth.signOut();
    } finally {
      setUser(null);
      setProfile(null);
      setSubscription(null);
      setIsAdmin(false);
      setModalOpen(false);
      setAuthNotice(null);
    }
  }, []);

  return (
    <AccountContext.Provider
      value={{
        user,
        profile,
        subscription,
        isAdmin,
        loading,
        modalOpen,
        authNotice,
        openAccountModal,
        closeAccountModal,
        refreshAccount,
        setAccountState,
        signOut,
      }}
    >
      {children}
      <AccountModal />
    </AccountContext.Provider>
  );
}
