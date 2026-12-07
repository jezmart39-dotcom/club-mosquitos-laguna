"use client";

import { useEffect, type ReactNode } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X } from "lucide-react";
import { useSmoothScroll } from "@/components/layout/SmoothScrollProvider";
import { cn } from "@/lib/utils";

interface ModalProps {
  open: boolean;
  onClose: () => void;
  titleId: string;
  children: ReactNode;
  maxWidthClass?: string;
}

export function Modal({
  open,
  onClose,
  titleId,
  children,
  maxWidthClass = "max-w-lg",
}: ModalProps) {
  const { acquireScrollLock } = useSmoothScroll();

  useEffect(() => {
    if (!open) return;

    const releaseScrollLock = acquireScrollLock();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      releaseScrollLock();
    };
  }, [open, onClose, acquireScrollLock]);

  return (
    <AnimatePresence>
      {open && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="fixed inset-0 z-[70] flex items-center justify-center p-4 sm:p-6"
        >
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            aria-hidden="true"
            className="fixed inset-0 overscroll-contain bg-[#040B07]/80 backdrop-blur-md"
          />

          <motion.div
            data-lenis-prevent
            initial={{ opacity: 0, y: 18, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 14, scale: 0.97 }}
            transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
            className={cn(
              "glass-card custom-scrollbar relative z-10 max-h-[90dvh] w-full overflow-y-auto overscroll-contain rounded-2xl border border-[#1E5631]/55 p-6 shadow-[0_28px_80px_rgba(0,0,0,0.8),0_0_50px_rgba(0,168,79,0.16)] sm:p-7",
              maxWidthClass,
            )}
          >
            <button
              type="button"
              onClick={onClose}
              aria-label="Cerrar ventana"
              className="absolute top-5 right-5 flex h-9 w-9 items-center justify-center rounded-full border border-[#1E5631]/60 bg-[#07130C] text-[#A3B8AC] transition hover:border-[#4ADE80]/60 hover:text-white"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
            {children}
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
