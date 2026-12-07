"use client";

import { useEffect, useId, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, User, X } from "lucide-react";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { useSmoothScroll } from "@/components/layout/SmoothScrollProvider";
import { cn } from "@/lib/utils";
import { useAccount } from "@/modules/account/AccountProvider";

const NAV_LINKS = [
  { id: "partidos", label: "PARTIDOS", href: "#partidos" },
  { id: "tabla", label: "POSICIÓN EN LA TABLA", href: "#tabla" },
  { id: "jugadores", label: "JUGADORES", href: "#jugadores" },
  { id: "abonos", label: "ABONO", href: "#abonos" },
  { id: "boletos", label: "BOLETOS", href: "#boletos" },
] as const;

export function FloatingNavbar() {
  const { scrollTo } = useSmoothScroll();
  const { user, profile, modalOpen, openAccountModal } = useAccount();
  const [activeId, setActiveId] = useState<string>("partidos");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuId = useId();

  useEffect(() => {
    const sections = NAV_LINKS.map((item) =>
      document.getElementById(item.id),
    ).filter((el): el is HTMLElement => el !== null);

    if (sections.length === 0) return;

    const observer = new IntersectionObserver(
      (entries) => {
        const visible = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => b.intersectionRatio - a.intersectionRatio);

        if (visible[0]?.target.id) {
          setActiveId(visible[0].target.id);
        }
      },
      {
        rootMargin: "-30% 0px -50% 0px",
        threshold: [0.15, 0.4, 0.7],
      },
    );

    sections.forEach((section) => observer.observe(section));
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setMobileMenuOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, []);

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
    href: string,
  ) => {
    event.preventDefault();
    setActiveId(id);
    setMobileMenuOpen(false);
    const targetElement = document.getElementById(id);
    if (targetElement) {
      scrollTo(targetElement);
      window.history.replaceState(null, "", href);
    }
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="pointer-events-none fixed inset-x-0 top-4 z-50 px-4"
    >
      <div className="mx-auto max-w-6xl">
        <div className="pointer-events-auto relative flex items-center justify-between gap-3 rounded-full border border-[#1E5631]/45 bg-[#07130C]/80 px-3.5 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-md sm:px-5">
          <a
            href="#hero"
            onClick={(event) => {
              event.preventDefault();
              setMobileMenuOpen(false);
              scrollTo("#hero");
            }}
            className="flex items-center gap-2.5 rounded-full pr-2 transition-opacity hover:opacity-90"
          >
            <ClubCrest size="sm" />
            <span className="text-sm font-extrabold tracking-[0.14em] text-white sm:text-base">
              MOSQUITOS
            </span>
          </a>

          <nav
            aria-label="Navegación principal"
            className="pointer-events-auto hidden items-center gap-1 lg:flex"
          >
            {NAV_LINKS.map((item) => {
              const isActive = activeId === item.id;
              return (
                <a
                  key={item.id}
                  href={item.href}
                  onClick={(event) => handleNavClick(event, item.id, item.href)}
                  aria-current={isActive ? "page" : undefined}
                  className={cn(
                    "relative rounded-full px-3.5 py-2 text-xs font-semibold tracking-[0.08em] transition-colors",
                    isActive
                      ? "text-white"
                      : "text-[#A3B8AC] hover:text-white",
                  )}
                >
                  {isActive && (
                    <motion.span
                      layoutId="navbar-active-pill"
                      transition={{
                        type: "spring",
                        stiffness: 380,
                        damping: 32,
                      }}
                      className="absolute inset-0 -z-10 rounded-full border border-[#4ADE80]/30 bg-[#00A84F]/20 shadow-[0_0_16px_rgba(0,168,79,0.25)]"
                    />
                  )}
                  {item.label}
                </a>
              );
            })}
          </nav>

          <div className="pointer-events-auto flex items-center gap-2">
            <button
              type="button"
              aria-label={user ? "Cuenta y perfil" : "Iniciar sesión"}
              aria-expanded={modalOpen}
              onClick={() => openAccountModal()}
              className="group flex h-10 items-center gap-1.5 rounded-full border-2 border-[#00A84F] bg-[#0C1D14] px-2.5 text-white shadow-[0_0_16px_rgba(0,168,79,0.28)] transition hover:border-[#4ADE80] hover:bg-[#112A1D]"
            >
              <span className="flex h-6 w-6 items-center justify-center overflow-hidden rounded-full bg-[#00A84F]/20 text-[#4ADE80]">
                {profile?.avatar_url ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img
                    src={profile.avatar_url}
                    alt=""
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                )}
              </span>
              <ChevronDown
                className={cn(
                  "h-3.5 w-3.5 text-[#A3B8AC] transition-transform duration-200",
                  modalOpen && "rotate-180 text-[#4ADE80]",
                )}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              aria-label={mobileMenuOpen ? "Cerrar menú" : "Abrir menú"}
              aria-expanded={mobileMenuOpen}
              aria-controls={mobileMenuId}
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              className="flex h-10 w-10 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#0C1D14] text-white transition hover:border-[#4ADE80]/50 lg:hidden"
            >
              {mobileMenuOpen ? (
                <X className="h-4 w-4" aria-hidden="true" />
              ) : (
                <Menu className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <AnimatePresence>
          {mobileMenuOpen && (
            <motion.nav
              id={mobileMenuId}
              aria-label="Navegación móvil"
              initial={{ opacity: 0, y: -12, scale: 0.98 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.98 }}
              transition={{ duration: 0.22, ease: "easeOut" }}
              className="glass-card pointer-events-auto mt-2.5 overflow-hidden rounded-2xl p-2 shadow-[0_20px_50px_rgba(0,0,0,0.65)] lg:hidden"
            >
              <ul className="flex flex-col gap-1">
                {NAV_LINKS.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <li key={item.id}>
                      <a
                        href={item.href}
                        onClick={(event) =>
                          handleNavClick(event, item.id, item.href)
                        }
                        aria-current={isActive ? "page" : undefined}
                        className={cn(
                          "flex items-center justify-between rounded-xl px-4 py-3 text-xs font-semibold tracking-[0.08em] transition-colors",
                          isActive
                            ? "border border-[#4ADE80]/30 bg-[#00A84F]/20 text-white"
                            : "text-[#A3B8AC] hover:bg-[#0F2218] hover:text-white",
                        )}
                      >
                        <span>{item.label}</span>
                        {isActive && (
                          <span className="h-1.5 w-1.5 rounded-full bg-[#4ADE80]" />
                        )}
                      </a>
                    </li>
                  );
                })}
              </ul>
            </motion.nav>
          )}
        </AnimatePresence>
      </div>
    </motion.header>
  );
}
