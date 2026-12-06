import { Suspense, type ReactNode } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { isAdmin } from "@/lib/supabase/is-admin";

function AdminLayoutSkeleton() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-[#040B07] text-xs font-semibold tracking-widest text-[#4ADE80] uppercase">
      Validando acceso exclusivo...
    </div>
  );
}

async function AdminAuthGate({ children }: { children: ReactNode }) {
  await connection();
  const authorized = await isAdmin();
  if (!authorized) {
    redirect("/");
  }
  return <>{children}</>;
}

export default function AdminLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<AdminLayoutSkeleton />}>
      <AdminAuthGate>{children}</AdminAuthGate>
    </Suspense>
  );
}
