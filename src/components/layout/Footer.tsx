"use client";

import { useState } from "react";
import { PrivacyModal } from "@/components/ui/PrivacyModal";

export function Footer() {
  const [privacyOpen, setPrivacyOpen] = useState(false);

  return (
    <>
      <footer className="border-t border-[#1E5631]/30 bg-[#040B07]/95 py-8">
        <div className="mx-auto flex w-full max-w-6xl flex-col items-center justify-between gap-4 px-4 text-xs text-[#A3B8AC] sm:flex-row sm:px-6">
          <p>Derechos Reservados © Club Mosquitos Laguna</p>

          <div className="flex flex-wrap items-center gap-6">
            <button
              type="button"
              onClick={() => setPrivacyOpen(true)}
              className="transition-colors hover:text-white"
            >
              Aviso y Políticas de Privacidad
            </button>

            <a
              href="https://www.instagram.com/clubmosquitos"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 text-[#A3B8AC] transition-colors hover:text-[#4ADE80]"
            >
              <svg
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="h-4 w-4"
                aria-hidden="true"
              >
                <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
                <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
                <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
              </svg>
              <span>@clubmosquitos</span>
            </a>
          </div>
        </div>
      </footer>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </>
  );
}
