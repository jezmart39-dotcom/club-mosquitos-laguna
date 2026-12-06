"use client";

import { useEffect, useId, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { ChevronDown, Menu, User, X } from "lucide-react";
import { ClubCrest } from "@/components/ui/ClubCrest";
import { useSmoothScroll } from "@/components/layout/SmoothScrollProvider";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { id: "partidos", label: "PARTIDOS", href: "#partidos" },
  { id: "tabla", label: "POSICIÓN EN LA TABLA", href: "#tabla" },
  { id: "jugadores", label: "JUGADORES", href: "#jugadores" },
  { id: "abonos", label: "ABONO", href: "#abonos" },
  { id: "boletos", label: "BOLETOS", href: "#boletos" },
] as const;

export function FloatingNavbar() {
  const { scrollTo } = useSmoothScroll();
  const [activeId, setActiveId] = useState<string>("partidos");
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const accountContainerRef = useRef<HTMLDivElement>(null);
  const mobileMenuId = useId();
  const accountPopoverId = useId();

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
        setAccountOpen(false);
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (
        accountOpen &&
        accountContainerRef.current &&
        !accountContainerRef.current.contains(event.target as Node)
      ) {
        setAccountOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [accountOpen]);

  const handleNavClick = (
    event: React.MouseEvent<HTMLAnchorElement>,
    id: string,
    href: string,
  ) => {
    event.preventDefault();
    setActiveId(id);
    setMobileMenuOpen(false);
    scrollTo(href);
  };

  return (
    <motion.header
      initial={{ opacity: 0, y: -18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
      className="fixed inset-x-0 top-4 z-50 px-4"
    >
      <div className="mx-auto max-w-6xl">
        <div className="relative flex items-center justify-between gap-3 rounded-full border border-[#1E5631]/45 bg-[#07130C]/80 px-3.5 py-2 shadow-[0_12px_40px_rgba(0,0,0,0.55)] backdrop-blur-md sm:px-5">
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
            className="hidden items-center gap-1 lg:flex"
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

          <div className="flex items-center gap-2">
            <div ref={accountContainerRef} className="relative">
              <button
                type="button"
                aria-label="Perfil de cuenta"
                aria-expanded={accountOpen}
                aria-controls={accountPopoverId}
                onClick={() => setAccountOpen((prev) => !prev)}
                className="group flex h-10 items-center gap-1.5 rounded-full border-2 border-[#00A84F] bg-[#0C1D14] px-2.5 text-white shadow-[0_0_16px_rgba(0,168,79,0.28)] transition hover:border-[#4ADE80] hover:bg-[#112A1D]"
              >
                <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#00A84F]/20 text-[#4ADE80]">
                  <User className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
                <ChevronDown
                  className={cn(
                    "h-3.5 w-3.5 text-[#A3B8AC] transition-transform duration-200",
                    accountOpen && "rotate-180 text-[#4ADE80]",
                  )}
                  aria-hidden="true"
                />
              </button>

              <AnimatePresence>
                {accountOpen && (
                  <motion.div
                    id={accountPopoverId}
                    role="region"
                    aria-label="Acceso de aficionado"
                    initial={{ opacity: 0, y: 8, scale: 0.96 }}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.96 }}
                    transition={{ duration: 0.2 }}
                    className="glass-card absolute right-0 mt-3 w-64 rounded-2xl p-4 shadow-[0_20px_50px_rgba(0,0,0,0.65)]"
                  >
                    <p className="text-xs font-semibold tracking-[0.12em] text-[#4ADE80] uppercase">
                      Cuenta de Aficionado
                    </p>
                    <p className="mt-1.5 text-xs leading-relaxed text-[#A3B8AC]">
                      El modal de perfil, avatar y gestión de abono se conectará
                      en la siguiente fase.
                    </p>
                    <button
                      type="button"
                      onClick={() => setAccountOpen(false)}
                      className="mt-3 w-full rounded-full border border-[#1E5631]/60 bg-[#07130C] px-3 py-1.5 text-xs font-semibold text-white transition hover:border-[#4ADE80]/60"
                    >
                      Entendido
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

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
              className="glass-card mt-2.5 overflow-hidden rounded-2xl p-2 shadow-[0_20px_50px_rgba(0,0,0,0.65)] lg:hidden"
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
