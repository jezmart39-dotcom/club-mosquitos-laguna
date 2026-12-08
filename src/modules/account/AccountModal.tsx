"use client";

import { useId, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "framer-motion";
import {
  ArrowRight,
  BadgeCheck,
  Camera,
  ChevronRight,
  Eye,
  EyeOff,
  LogOut,
  ShieldAlert,
  Trash2,
  User,
} from "lucide-react";
import { Modal } from "@/components/ui/Modal";
import { PrivacyModal } from "@/components/ui/PrivacyModal";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { SubscriptionPlan } from "@/types/database";
import { useAccount } from "./AccountProvider";

const MAX_AVATAR_BYTES = 5 * 1024 * 1024;
const ALLOWED_AVATAR_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
]);

const PLAN_LABELS: Record<SubscriptionPlan, string> = {
  gold: "Abono Gold",
  silver: "Abono Silver",
  estandar: "Abono Estándar",
};

const PLAN_PRICING: Record<string, string> = {
  "gold-semestral": "$699 MXN / Semestre",
  "silver-monthly": "Renovación mensual • $15 MXN / Mes",
  "silver-semestral": "Renovación semestral • $80 MXN / Semestre",
  "estandar-monthly": "Renovación mensual • $10 MXN / Mes",
  "estandar-semestral": "Renovación semestral • $45 MXN / Semestre",
};

export function AccountModal() {
  const {
    user,
    profile,
    subscription,
    isAdmin,
    modalOpen,
    authNotice,
    closeAccountModal,
    refreshAccount,
    setAccountState,
    signOut,
  } = useAccount();

  const router = useRouter();
  const titleId = useId();
  const usernameInputId = useId();
  const emailInputId = useId();
  const passwordInputId = useId();
  const signupUsernameId = useId();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [authTab, setAuthTab] = useState<"login" | "register">("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [signupUsername, setSignupUsername] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [usernameDraft, setUsernameDraft] = useState<string | null>(null);
  const [busyAction, setBusyAction] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: "success" | "error";
    text: string;
  } | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [privacyOpen, setPrivacyOpen] = useState(false);

  const username = usernameDraft ?? profile?.username ?? "";

  const handleCloseModal = () => {
    setStatusMessage(null);
    setConfirmDelete(false);
    setShowPassword(false);
    setUsernameDraft(null);
    closeAccountModal();
  };

  const handleAuthSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusMessage(null);
    setBusyAction("auth");

    try {
      const supabase = createClient();

      if (authTab === "login") {
        const { error } = await supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        });
        if (error) {
          setStatusMessage({
            type: "error",
            text: "Correo o contraseña incorrectos.",
          });
          return;
        }
        await refreshAccount();
        setPassword("");
        setStatusMessage({
          type: "success",
          text: "Sesión iniciada correctamente.",
        });
      } else {
        const cleanUsername = signupUsername.trim();
        if (cleanUsername.length < 2) {
          setStatusMessage({
            type: "error",
            text: "Ingresa un nombre de usuario de al menos 2 caracteres.",
          });
          return;
        }
        const { data, error } = await supabase.auth.signUp({
          email: email.trim(),
          password,
          options: {
            data: {
              username: cleanUsername,
            },
          },
        });
        if (error) {
          setStatusMessage({ type: "error", text: error.message });
          return;
        }
        if (data.session) {
          await refreshAccount();
          setPassword("");
        } else {
          setStatusMessage({
            type: "success",
            text: "Cuenta creada. Revisa tu correo para confirmar tu acceso.",
          });
        }
      }
    } catch {
      setStatusMessage({
        type: "error",
        text: "No se pudo conectar con el servicio de autenticación.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleAvatarChange = async (
    event: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setStatusMessage(null);

    if (!ALLOWED_AVATAR_TYPES.has(file.type)) {
      setStatusMessage({
        type: "error",
        text: "Formato no válido. Usa únicamente JPG, PNG o WebP.",
      });
      return;
    }

    if (file.size > MAX_AVATAR_BYTES) {
      setStatusMessage({
        type: "error",
        text: "La imagen excede el máximo de 5 MB permitido.",
      });
      return;
    }

    setBusyAction("avatar");
    try {
      const formData = new FormData();
      formData.append("file", file);

      const response = await fetch("/api/account/avatar", {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage({
          type: "error",
          text: data.error ?? "No se pudo actualizar la foto de perfil.",
        });
        return;
      }

      setAccountState({ profile: data.profile });
      await refreshAccount();
      router.refresh();
      setStatusMessage({
        type: "success",
        text: "Foto de perfil actualizada.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Error de red al subir la fotografía.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveUsername = async (event: React.FormEvent) => {
    event.preventDefault();
    setStatusMessage(null);
    setBusyAction("profile");

    try {
      const response = await fetch("/api/account/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage({
          type: "error",
          text: data.error ?? "No se pudo actualizar el nombre de usuario.",
        });
        return;
      }

      setAccountState({ profile: data.profile });
      setUsernameDraft(null);
      await refreshAccount();
      router.refresh();
      setStatusMessage({
        type: "success",
        text: "Cambios guardados correctamente.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Error al guardar el perfil.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleSubscriptionToggle = async (action: "cancel" | "reactivate") => {
    setStatusMessage(null);
    setBusyAction("subscription");

    try {
      const response = await fetch("/api/stripe/subscription/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage({
          type: "error",
          text: data.error ?? "No se pudo actualizar tu membresía.",
        });
        return;
      }

      setAccountState({ subscription: data.subscription });
      await refreshAccount();
      router.refresh();
      setStatusMessage({
        type: "success",
        text:
          action === "cancel"
            ? "Renovación automática cancelada al final del periodo."
            : "Membresía reactivada correctamente.",
      });
    } catch {
      setStatusMessage({
        type: "error",
        text: "Error al actualizar la suscripción.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleOpenBillingPortal = async () => {
    setStatusMessage(null);
    setBusyAction("portal");

    try {
      const response = await fetch("/api/stripe/subscription/manage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: "portal" }),
      });
      const data = await response.json();

      if (!response.ok || !data.url) {
        setStatusMessage({
          type: "error",
          text:
            data.error ??
            "No se pudo abrir el portal de métodos de pago de Stripe.",
        });
        return;
      }

      window.location.assign(data.url);
    } catch {
      setStatusMessage({
        type: "error",
        text: "Error de red al abrir el portal de pagos.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const handleDeleteAccount = async () => {
    setStatusMessage(null);
    setBusyAction("delete");

    try {
      const response = await fetch("/api/account/delete", {
        method: "DELETE",
      });
      const data = await response.json();

      if (!response.ok) {
        setStatusMessage({
          type: "error",
          text: data.error ?? "No se pudo eliminar tu cuenta.",
        });
        return;
      }

      await signOut();
    } catch {
      setStatusMessage({
        type: "error",
        text: "Error al procesar la eliminación de la cuenta.",
      });
    } finally {
      setBusyAction(null);
    }
  };

  const subKey = subscription
    ? `${subscription.plan}-${subscription.billing_cycle}`
    : "";
  const isCanceledRenewal = subscription?.status === "canceled";
  const isPastDue = subscription?.status === "past_due";

  return (
    <>
      <Modal
        open={modalOpen}
        onClose={handleCloseModal}
        titleId={titleId}
        maxWidthClass="max-w-xl"
      >
        {!user ? (
          <div>
            <div className="pr-10">
              <h2 id={titleId} className="text-2xl font-extrabold text-white">
                {authTab === "login" ? "Iniciar Sesión" : "Crear Cuenta"}
              </h2>
              <p className="mt-1 text-sm text-[#A3B8AC]">
                Accede a tu cuenta de aficionado de Club Mosquitos Laguna.
              </p>
            </div>

            {authNotice && (
              <div className="mt-4 rounded-xl border border-[#4ADE80]/35 bg-[#00A84F]/15 px-4 py-2.5 text-xs font-medium text-[#4ADE80]">
                {authNotice}
              </div>
            )}

            <div className="mt-5 grid grid-cols-2 rounded-full border border-[#1E5631]/60 bg-[#07130C] p-1">
              {(["login", "register"] as const).map((tab) => {
                const active = authTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => {
                      setAuthTab(tab);
                      setStatusMessage(null);
                    }}
                    className={cn(
                      "relative rounded-full py-2 text-xs font-bold transition-colors",
                      active ? "text-white" : "text-[#A3B8AC] hover:text-white",
                    )}
                  >
                    {active && (
                      <motion.span
                        layoutId="auth-tab-pill"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 30,
                        }}
                        className="absolute inset-0 -z-10 rounded-full bg-[#00A84F]"
                      />
                    )}
                    {tab === "login" ? "Iniciar Sesión" : "Crear Cuenta"}
                  </button>
                );
              })}
            </div>

            <form onSubmit={handleAuthSubmit} className="mt-5 space-y-4">
              {authTab === "register" && (
                <div>
                  <label
                    htmlFor={signupUsernameId}
                    className="block text-[11px] font-bold tracking-[0.12em] text-[#A3B8AC] uppercase"
                  >
                    Nombre de usuario
                  </label>
                  <input
                    id={signupUsernameId}
                    name="username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    autoComplete="name"
                    spellCheck={false}
                    value={signupUsername}
                    onChange={(event) => setSignupUsername(event.target.value)}
                    placeholder="Ej. Mateo Guerrero"
                    className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-4 py-3 text-sm text-white placeholder:text-[#A3B8AC]/50 focus:border-[#4ADE80] focus:outline-none"
                  />
                </div>
              )}

              <div>
                <label
                  htmlFor={emailInputId}
                  className="block text-[11px] font-bold tracking-[0.12em] text-[#A3B8AC] uppercase"
                >
                  Correo electrónico
                </label>
                <input
                  id={emailInputId}
                  name="email"
                  type="email"
                  required
                  autoComplete="username"
                  spellCheck={false}
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="aficionado@correo.com"
                  className="mt-1.5 w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] px-4 py-3 text-sm text-white placeholder:text-[#A3B8AC]/50 focus:border-[#4ADE80] focus:outline-none"
                />
              </div>

              <div>
                <label
                  htmlFor={passwordInputId}
                  className="block text-[11px] font-bold tracking-[0.12em] text-[#A3B8AC] uppercase"
                >
                  Contraseña
                </label>
                <div className="relative mt-1.5">
                  <input
                    id={passwordInputId}
                    name="password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={6}
                    autoComplete={
                      authTab === "login" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    placeholder="Mínimo 6 caracteres"
                    className="w-full rounded-xl border border-[#1E5631]/60 bg-[#07130C] py-3 pr-12 pl-4 text-sm text-white placeholder:text-[#A3B8AC]/50 focus:border-[#4ADE80] focus:outline-none"
                  />
                  <button
                    type="button"
                    aria-pressed={showPassword}
                    aria-label={
                      showPassword
                        ? "Ocultar contraseña"
                        : "Mostrar contraseña"
                    }
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute inset-y-0 right-2 flex items-center px-2 text-[#A3B8AC] hover:text-white"
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" aria-hidden="true" />
                    ) : (
                      <Eye className="h-4 w-4" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </div>

              {statusMessage && (
                <p
                  role="status"
                  aria-live="polite"
                  className={cn(
                    "rounded-xl border px-3.5 py-2.5 text-xs font-medium",
                    statusMessage.type === "error"
                      ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                      : "border-[#4ADE80]/40 bg-[#00A84F]/15 text-[#4ADE80]",
                  )}
                >
                  {statusMessage.text}
                </p>
              )}

              <button
                type="submit"
                disabled={busyAction === "auth"}
                className="w-full rounded-full bg-[#00A84F] py-3 text-sm font-bold text-white shadow-[0_0_24px_rgba(0,168,79,0.4)] transition hover:bg-[#16A34A] disabled:opacity-60"
              >
                {busyAction === "auth"
                  ? "Procesando..."
                  : authTab === "login"
                    ? "Iniciar Sesión"
                    : "Crear Cuenta"}
              </button>
            </form>
          </div>
        ) : (
          <div>
            <div className="border-b border-[#1E5631]/40 pb-4 pr-10">
              <h2 id={titleId} className="text-2xl font-extrabold text-white">
                Cuenta y Perfil
              </h2>
              <p className="mt-1 text-sm text-[#A3B8AC]">
                Administra tu perfil de aficionado y tu suscripción.
              </p>
            </div>

            {statusMessage && (
              <p
                role="status"
                aria-live="polite"
                className={cn(
                  "mt-4 rounded-xl border px-3.5 py-2.5 text-xs font-medium",
                  statusMessage.type === "error"
                    ? "border-rose-500/40 bg-rose-500/10 text-rose-300"
                    : "border-[#4ADE80]/40 bg-[#00A84F]/15 text-[#4ADE80]",
                )}
              >
                {statusMessage.text}
              </p>
            )}

            {/* EDITAR PERFIL */}
            <div className="mt-5">
              <p className="text-xs font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
                EDITAR PERFIL
              </p>

              <div className="mt-3 flex flex-wrap items-center gap-4 rounded-2xl border border-[#1E5631]/45 bg-[#07130C]/85 p-4">
                <div className="flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-full border-2 border-[#1E5631]/80 bg-[#0C1D14]">
                  {profile?.avatar_url ? (
                    /* eslint-disable-next-line @next/next/no-img-element */
                    <img
                      src={profile.avatar_url}
                      alt="Foto de perfil"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <User className="h-7 w-7 text-[#A3B8AC]" aria-hidden="true" />
                  )}
                </div>

                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleAvatarChange}
                    className="sr-only"
                  />
                  <button
                    type="button"
                    disabled={busyAction === "avatar"}
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/70 bg-[#0C1D14] px-4 py-2 text-xs font-bold text-white transition hover:border-[#4ADE80]/60 disabled:opacity-60"
                  >
                    <Camera className="h-3.5 w-3.5 text-[#4ADE80]" aria-hidden="true" />
                    <span>
                      {busyAction === "avatar" ? "Subiendo..." : "Cambiar foto"}
                    </span>
                  </button>
                  <p className="mt-1.5 text-[11px] text-[#A3B8AC]">
                    Máximo 5 MB (JPG/PNG/WebP)
                  </p>
                </div>
              </div>

              <form onSubmit={handleSaveUsername} className="mt-4">
                <label
                  htmlFor={usernameInputId}
                  className="block text-[11px] font-bold tracking-[0.12em] text-[#A3B8AC] uppercase"
                >
                  NOMBRE DE USUARIO
                </label>
                <div className="mt-1.5 flex flex-col gap-2.5 sm:flex-row">
                  <input
                    id={usernameInputId}
                    name="username"
                    type="text"
                    required
                    minLength={2}
                    maxLength={50}
                    spellCheck={false}
                    value={username}
                    onChange={(event) => setUsernameDraft(event.target.value)}
                    placeholder="Tu nombre de aficionado"
                    className="flex-1 rounded-full border border-[#1E5631]/60 bg-[#07130C] px-4 py-2.5 text-sm text-white focus:border-[#4ADE80] focus:outline-none"
                  />
                  <button
                    type="submit"
                    disabled={busyAction === "profile"}
                    className="rounded-full bg-[#00A84F] px-5 py-2.5 text-xs font-bold text-white shadow-[0_0_20px_rgba(0,168,79,0.35)] transition hover:bg-[#16A34A] disabled:opacity-60"
                  >
                    {busyAction === "profile"
                      ? "Guardando..."
                      : "Guardar cambios"}
                  </button>
                </div>
              </form>
            </div>

            {/* INFORMACIÓN DE TU CUENTA */}
            <div className="mt-6">
              <p className="text-xs font-bold tracking-[0.14em] text-[#4ADE80] uppercase">
                INFORMACIÓN DE TU CUENTA
              </p>

              <div className="mt-3 rounded-2xl border border-[#1E5631]/45 bg-[#07130C]/85 p-4">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <BadgeCheck
                      className="mt-0.5 h-5 w-5 shrink-0 text-[#4ADE80]"
                      aria-hidden="true"
                    />
                    <div>
                      <p className="text-sm font-extrabold text-white">
                        {subscription
                          ? `${PLAN_LABELS[subscription.plan]} ${isCanceledRenewal ? "(Cancelado)" : isPastDue ? "(Pago Pendiente)" : "Activo"}`
                          : "Sin abono activo"}
                      </p>
                      <p className="mt-0.5 text-xs text-[#A3B8AC]">
                        {subscription
                          ? PLAN_PRICING[subKey] ?? "Membresía oficial vigente"
                          : "Adquiere un abono oficial para obtener boletos gratis."}
                      </p>
                    </div>
                  </div>

                  {subscription && (
                    <span
                      className={cn(
                        "rounded-full border px-2.5 py-0.5 text-[10px] font-bold tracking-wider uppercase",
                        isCanceledRenewal || isPastDue
                          ? "border-amber-400/40 bg-amber-400/10 text-amber-300"
                          : "border-[#4ADE80]/40 bg-[#00A84F]/15 text-[#4ADE80]",
                      )}
                    >
                      {isCanceledRenewal
                        ? "NO SE RENOVARÁ"
                        : isPastDue
                          ? "PAGO PENDIENTE"
                          : "ACTIVO"}
                    </span>
                  )}
                </div>

                {subscription && (
                  <div className="mt-4 flex flex-wrap gap-2.5">
                    <button
                      type="button"
                      disabled={
                        busyAction === "subscription" ||
                        busyAction === "portal" ||
                        isCanceledRenewal
                      }
                      onClick={() => handleSubscriptionToggle("cancel")}
                      className="rounded-full border border-[#1E5631]/70 bg-[#0C1D14] px-4 py-2 text-xs font-semibold text-[#A3B8AC] transition hover:border-white/30 hover:text-white disabled:opacity-45"
                    >
                      Cancelar renovación mensual
                    </button>

                    <button
                      type="button"
                      disabled={
                        busyAction === "subscription" ||
                        busyAction === "portal" ||
                        !isCanceledRenewal
                      }
                      onClick={() => handleSubscriptionToggle("reactivate")}
                      className="rounded-full border border-[#4ADE80]/45 bg-[#00A84F]/15 px-4 py-2 text-xs font-bold text-[#4ADE80] transition hover:bg-[#00A84F]/25 disabled:opacity-45"
                    >
                      Reactivar membresía
                    </button>

                    {subscription.stripe_customer_id && (
                      <button
                        type="button"
                        disabled={
                          busyAction === "subscription" ||
                          busyAction === "portal"
                        }
                        onClick={handleOpenBillingPortal}
                        className="rounded-full border border-[#1E5631]/70 bg-[#07130C] px-4 py-2 text-xs font-semibold text-white transition hover:border-[#4ADE80]/50 disabled:opacity-45"
                      >
                        {busyAction === "portal"
                          ? "Abriendo portal..."
                          : "Administrar método de pago"}
                      </button>
                    )}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => setPrivacyOpen(true)}
                className="mt-3 flex w-full items-center justify-between rounded-2xl border border-[#1E5631]/45 bg-[#07130C]/85 px-4 py-3 text-xs font-semibold text-white transition hover:border-[#4ADE80]/50"
              >
                <span>Aviso y Políticas de Privacidad</span>
                <ChevronRight
                  className="h-4 w-4 text-[#4ADE80]"
                  aria-hidden="true"
                />
              </button>

              {isAdmin && (
                <Link
                  href="/admin"
                  onClick={handleCloseModal}
                  className="mt-3 flex w-full items-center justify-between rounded-2xl border border-[#4ADE80]/40 bg-[#00A84F]/15 px-4 py-3 text-xs font-bold text-[#4ADE80] transition hover:bg-[#00A84F]/25"
                >
                  <span>Panel de Administrador</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              )}
            </div>

            {/* Pie del modal: Cerrar sesión & Eliminar cuenta definitivamente */}
            <div className="mt-6 border-t border-[#1E5631]/40 pt-5">
              <AnimatePresence mode="wait">
                {confirmDelete ? (
                  <motion.div
                    key="confirm-delete"
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    className="rounded-2xl border border-rose-500/45 bg-rose-950/35 p-4"
                  >
                    <div className="flex items-start gap-2.5">
                      <ShieldAlert
                        className="mt-0.5 h-5 w-5 shrink-0 text-rose-400"
                        aria-hidden="true"
                      />
                      <div>
                        <p className="text-xs font-bold text-white">
                          ¿Eliminar tu cuenta definitivamente?
                        </p>
                        <p className="mt-1 text-[11px] leading-relaxed text-rose-200/80">
                          Esta acción borrará permanentemente tu perfil, abonos y
                          boletos digitales y no se puede deshacer.
                        </p>
                      </div>
                    </div>

                    <div className="mt-3 flex flex-wrap justify-end gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmDelete(false)}
                        className="rounded-full border border-[#1E5631]/60 bg-[#07130C] px-4 py-2 text-xs font-semibold text-white"
                      >
                        Cancelar
                      </button>
                      <button
                        type="button"
                        disabled={busyAction === "delete"}
                        onClick={handleDeleteAccount}
                        className="rounded-full bg-rose-600 px-4 py-2 text-xs font-bold text-white transition hover:bg-rose-500 disabled:opacity-60"
                      >
                        {busyAction === "delete"
                          ? "Eliminando..."
                          : "Sí, eliminar cuenta"}
                      </button>
                    </div>
                  </motion.div>
                ) : (
                  <motion.div
                    key="footer-actions"
                    initial={{ opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{ opacity: 0 }}
                    className="flex flex-wrap items-center justify-between gap-3"
                  >
                    <button
                      type="button"
                      onClick={signOut}
                      className="inline-flex items-center gap-2 rounded-full border border-[#1E5631]/60 bg-[#0C1D14] px-4 py-2.5 text-xs font-bold text-white transition hover:border-[#4ADE80]/50"
                    >
                      <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Cerrar sesión</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDelete(true)}
                      className="inline-flex items-center gap-2 rounded-full border border-rose-500/45 bg-rose-500/10 px-4 py-2.5 text-xs font-bold text-rose-300 transition hover:bg-rose-500/20"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Eliminar cuenta definitivamente</span>
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        )}
      </Modal>

      <PrivacyModal open={privacyOpen} onClose={() => setPrivacyOpen(false)} />
    </>
  );
}
