"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "framer-motion";
import {
  Award,
  BarChart3,
  CalendarDays,
  CheckCircle2,
  ExternalLink,
  Menu,
  Shield,
  Ticket,
  Users,
  X,
} from "lucide-react";
import { cn } from "@/lib/utils";

export type AdminToast = {
  id: number;
  type: "success" | "error";
  text: string;
};

interface AdminShellProps {
  adminEmail: string;
  toast: AdminToast | null;
  onDismissToast: () => void;
  children: ReactNode;
}

const ADMIN_NAV_ITEMS = [
  { id: "admin-partidos", label: "Partidos", icon: CalendarDays },
  { id: "admin-tabla", label: "Tabla General", icon: BarChart3 },
  { id: "admin-jugadores", label: "Jugadores y Galería", icon: Users },
  { id: "admin-abonados", label: "Abonados", icon: Award },
  { id: "admin-boletos", label: "Boletos", icon: Ticket },
] as const;

export function AdminShell({
  adminEmail,
  toast,
  onDismissToast,
  children,
}: AdminShellProps) {
  const [activeNav, setActiveNav] = useState<string>("admin-partidos");
  const [drawerOpen, setDrawerOpen] = useState(false);

  const handleNavClick = (id: string) => {
    setActiveNav(id);
    setDrawerOpen(false);
    const target = document.getElementById(id);
    target?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-[#07130C] p-5">
      <div>
        <div className="flex items-center gap-3 border-b border-[#1E5631]/40 pb-5">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/images/escudo-mosquitos.png"
            alt="Club Mosquitos Laguna"
            className="h-9 w-9 shrink-0 object-contain"
          />
          <div>
            <p className="text-sm font-extrabold tracking-wide text-white">
              Mosquitos
            </p>
            <span className="inline-block rounded-md bg-[#00A84F]/20 px-1.5 py-0.5 text-[10px] font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
              ADMIN
            </span>
          </div>
        </div>

        <nav aria-label="Secciones de administración" className="mt-6 space-y-1.5">
          {ADMIN_NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeNav === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => handleNavClick(item.id)}
                className={cn(
                  "relative flex w-full items-center gap-3 rounded-xl px-3.5 py-2.5 text-left text-xs font-semibold transition-colors",
                  active
                    ? "text-[#4ADE80]"
                    : "text-[#A3B8AC] hover:bg-[#0C1D14] hover:text-white",
                )}
              >
                {active && (
                  <motion.span
                    layoutId="admin-sidebar-pill"
                    transition={{ type: "spring", stiffness: 380, damping: 32 }}
                    className="absolute inset-0 -z-10 rounded-xl border border-[#4ADE80]/30 bg-[#00A84F]/15"
                  />
                )}
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="border-t border-[#1E5631]/40 pt-4">
        <div className="flex items-center gap-2.5 rounded-xl border border-[#1E5631]/45 bg-[#0C1D14] px-3 py-2.5">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#4ADE80]/40 bg-[#00A84F]/15 text-[#4ADE80]">
            <Shield className="h-4 w-4" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="truncate text-xs font-bold text-white">
              {adminEmail}
            </p>
            <p className="text-[10px] font-semibold text-[#4ADE80]">
              Acceso Exclusivo
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen overflow-x-clip bg-[#040B07] text-white">
      {/* Desktop Fixed Sidebar */}
      <aside className="hidden border-r border-[#1E5631]/35 lg:fixed lg:inset-y-0 lg:left-0 lg:block lg:w-64">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      <AnimatePresence>
        {drawerOpen && (
          <div className="fixed inset-0 z-50 lg:hidden">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setDrawerOpen(false)}
              className="fixed inset-0 bg-[#040B07]/75 backdrop-blur-sm"
            />
            <motion.aside
              initial={{ x: -260 }}
              animate={{ x: 0 }}
              exit={{ x: -260 }}
              transition={{ duration: 0.24, ease: "easeOut" }}
              className="fixed inset-y-0 left-0 z-10 w-64 border-r border-[#1E5631]/45"
            >
              <button
                type="button"
                aria-label="Cerrar menú"
                onClick={() => setDrawerOpen(false)}
                className="absolute top-4 right-4 flex h-8 w-8 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#0C1D14] text-white"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
              {sidebarContent}
            </motion.aside>
          </div>
        )}
      </AnimatePresence>

      {/* Main Content */}
      <div className="lg:pl-64">
        <header className="sticky top-0 z-30 border-b border-[#1E5631]/30 bg-[#040B07]/90 px-4 py-4 backdrop-blur-md sm:px-8">
          <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <button
                type="button"
                aria-label="Abrir menú de administración"
                onClick={() => setDrawerOpen(true)}
                className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#1E5631]/60 bg-[#0C1D14] text-white lg:hidden"
              >
                <Menu className="h-4 w-4" aria-hidden="true" />
              </button>
              <div>
                <p className="text-[10px] font-bold tracking-[0.16em] text-[#4ADE80] uppercase">
                  PANEL DE CONTROL • CLUB MOSQUITOS LAGUNA
                </p>
                <h1 className="text-xl font-extrabold tracking-tight text-white sm:text-2xl">
                  Administración del Club
                </h1>
              </div>
            </div>

            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/70 bg-[#0C1D14] px-4 py-2 text-xs font-bold text-white transition hover:border-[#4ADE80]/60 hover:bg-[#0F2218]"
            >
              <span>Ver Sitio Público</span>
              <ExternalLink className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
            </Link>
          </div>
        </header>

        <main className="mx-auto max-w-6xl space-y-8 px-4 py-8 sm:px-8">
          {children}
        </main>
      </div>

      {/* Toast Notification */}
      <AnimatePresence>
        {toast && (
          <motion.div
            key={toast.id}
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 20, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 12, scale: 0.96 }}
            className={cn(
              "fixed right-5 bottom-5 z-[80] flex max-w-sm items-center gap-3 rounded-2xl border px-4 py-3 text-xs font-semibold shadow-[0_20px_50px_rgba(0,0,0,0.75)] backdrop-blur-md",
              toast.type === "error"
                ? "border-rose-500/50 bg-rose-950/90 text-rose-200"
                : "border-[#4ADE80]/50 bg-[#0C1D14]/95 text-white",
            )}
          >
            <CheckCircle2
              className={cn(
                "h-4 w-4 shrink-0",
                toast.type === "error" ? "text-rose-400" : "text-[#4ADE80]",
              )}
              aria-hidden="true"
            />
            <span className="flex-1">{toast.text}</span>
            <button
              type="button"
              onClick={onDismissToast}
              aria-label="Cerrar notificación"
              className="text-[#A3B8AC] hover:text-white"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
