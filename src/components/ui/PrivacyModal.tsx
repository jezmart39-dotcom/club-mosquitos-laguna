"use client";

import { useId } from "react";
import { ShieldCheck } from "lucide-react";
import { Modal } from "@/components/ui/Modal";

interface PrivacyModalProps {
  open: boolean;
  onClose: () => void;
}

export function PrivacyModal({ open, onClose }: PrivacyModalProps) {
  const titleId = useId();

  return (
    <Modal open={open} onClose={onClose} titleId={titleId} maxWidthClass="max-w-xl">
      <div className="pr-8">
        <div className="inline-flex items-center gap-2 rounded-full border border-[#4ADE80]/30 bg-[#00A84F]/15 px-3 py-1 text-[11px] font-bold tracking-[0.12em] text-[#4ADE80] uppercase">
          <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Club Mosquitos Laguna</span>
        </div>
        <h2 id={titleId} className="mt-3 text-2xl font-extrabold text-white">
          Aviso y Políticas de Privacidad
        </h2>
        <p className="mt-1 text-xs text-[#A3B8AC]">
          Última actualización: Temporada 2026
        </p>
      </div>

      <div className="mt-5 space-y-4 text-sm leading-relaxed text-[#A3B8AC]">
        <p>
          <strong className="text-white">1. Responsable de los datos:</strong>{" "}
          Club Mosquitos Laguna resguarda únicamente la información necesaria
          para gestionar tu cuenta de aficionado, emisión de boletos digitales QR
          y administración de abonos oficiales.
        </p>
        <p>
          <strong className="text-white">2. Datos recopilados:</strong> Correo
          electrónico, nombre de usuario, fotografía de perfil opcional (máximo 5
          MB) e historial de abonos o boletos adquiridos dentro de la plataforma.
        </p>
        <p>
          <strong className="text-white">3. Pagos seguros:</strong> Los pagos se
          procesan mediante pasarela cifrada SSL con Stripe. Club Mosquitos
          Laguna nunca almacena números completos de tarjeta ni códigos CVV en
          sus servidores.
        </p>
        <p>
          <strong className="text-white">4. Derechos ARCO y eliminación:</strong>{" "}
          Puedes editar tu perfil, cancelar tu renovación o eliminar
          definitivamente tu cuenta en cualquier momento desde el modal de{" "}
          <span className="text-white">Cuenta y Perfil</span>.
        </p>
      </div>

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white transition hover:bg-[#16A34A]"
        >
          Cerrar
        </button>
      </div>
    </Modal>
  );
}
