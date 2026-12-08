"use client";

import { useId, useMemo, useState } from "react";
import { Search } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Match } from "@/types/database";
import type { AdminTicketBuyerRow } from "./queries";

interface AdminTicketsModuleProps {
  ticketBuyers: AdminTicketBuyerRow[];
  matches: Match[];
}

function formatPurchaseDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("es-MX", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      timeZone: "America/Mexico_City",
    }).format(new Date(iso));
  } catch {
    return iso;
  }
}

export function AdminTicketsModule({
  ticketBuyers,
  matches,
}: AdminTicketsModuleProps) {
  const [matchFilter, setMatchFilter] = useState<string>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const searchId = useId();
  const matchSelectId = useId();

  const filteredBuyers = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    return ticketBuyers.filter((buyer) => {
      if (matchFilter !== "all" && buyer.match_id !== matchFilter) {
        return false;
      }
      if (!query) return true;
      return (
        buyer.buyer_name.toLowerCase().includes(query) ||
        buyer.buyer_email.toLowerCase().includes(query)
      );
    });
  }, [ticketBuyers, matchFilter, searchQuery]);

  return (
    <section
      id="admin-boletos"
      className="glass-card scroll-mt-24 rounded-2xl p-6"
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2 className="text-xl font-extrabold text-white">
          Compradores de Boletos
        </h2>

        <div className="flex flex-wrap items-center gap-3">
          <div className="relative">
            <label htmlFor={searchId} className="sr-only">
              Buscar por nombre o correo
            </label>
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-[#A3B8AC]"
              aria-hidden="true"
            />
            <input
              id={searchId}
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Buscar nombre o correo..."
              className="rounded-full border border-[#1E5631]/65 bg-[#07130C] py-2 pr-4 pl-8 text-xs text-white placeholder:text-[#A3B8AC]/60 focus:border-[#4ADE80] focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor={matchSelectId} className="sr-only">
              Filtrar por partido
            </label>
            <select
              id={matchSelectId}
              value={matchFilter}
              onChange={(e) => setMatchFilter(e.target.value)}
              className="rounded-full border border-[#1E5631]/65 bg-[#07130C] px-4 py-2 text-xs font-semibold text-white focus:border-[#4ADE80] focus:outline-none"
            >
              <option value="all">Todos los partidos</option>
              {matches.map((match) => (
                <option key={match.id} value={match.id}>
                  vs {match.opponent}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div
        data-lenis-prevent
        className="custom-scrollbar mt-5 overflow-x-auto rounded-2xl border border-[#1E5631]/40 bg-[#07130C]/75"
      >
        <table className="w-full min-w-[620px] border-collapse text-left text-xs">
          <thead>
            <tr className="border-b border-[#1E5631]/40 text-[10px] font-bold tracking-[0.14em] text-[#A3B8AC] uppercase">
              <th scope="col" className="px-4 py-3.5">
                NOMBRE
              </th>
              <th scope="col" className="px-4 py-3.5">
                CORREO
              </th>
              <th scope="col" className="px-4 py-3.5">
                PARTIDO
              </th>
              <th scope="col" className="px-4 py-3.5">
                TIPO
              </th>
              <th scope="col" className="px-4 py-3.5 text-right">
                FECHA DE COMPRA
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#1E5631]/25">
            {filteredBuyers.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="px-4 py-6 text-center text-xs text-[#A3B8AC]"
                >
                  No hay boletos registrados que coincidan con el filtro.
                </td>
              </tr>
            ) : (
              filteredBuyers.map((buyer) => {
                const isFree = buyer.ticket_type === "subscriber_free";
                return (
                  <tr
                    key={buyer.id}
                    className="transition-colors hover:bg-[#0C1D14]/65"
                  >
                    <th scope="row" className="px-4 py-3.5 font-bold text-white">
                      {buyer.buyer_name}
                    </th>
                    <td className="px-4 py-3.5 text-[#A3B8AC]">
                      {buyer.buyer_email}
                    </td>
                    <td className="px-4 py-3.5 text-white">
                      {buyer.match_label}
                    </td>
                    <td className="px-4 py-3.5">
                      <span
                        className={cn(
                          "inline-flex rounded-full border px-2.5 py-0.5 text-[11px] font-bold",
                          isFree
                            ? "border-[#4ADE80]/40 bg-[#00A84F]/15 text-[#4ADE80]"
                            : "border-[#1E5631]/70 bg-[#0C1D14] text-white",
                        )}
                      >
                        {isFree
                          ? "Abonado Gratis"
                          : `Pagado $${buyer.amount_paid_mxn} MXN`}
                      </span>
                    </td>
                    <td className="px-4 py-3.5 text-right text-[#A3B8AC] tabular-nums">
                      {formatPurchaseDate(buyer.created_at)}
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
