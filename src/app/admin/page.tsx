import { Suspense } from "react";
import { redirect } from "next/navigation";
import { connection } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { isAdminEmail } from "@/lib/supabase/is-admin";
import { AdminDashboard } from "@/modules/admin/AdminDashboard";
import { getAdminDashboardData } from "@/modules/admin/queries";

function AdminPageSkeleton() {
  return (
    <div className="min-h-screen bg-[#040B07] p-8">
      <div className="mx-auto max-w-6xl space-y-6">
        <div className="glass-card h-20 animate-pulse rounded-2xl" />
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-4">
          <div className="glass-card h-28 animate-pulse rounded-2xl" />
          <div className="glass-card h-28 animate-pulse rounded-2xl" />
          <div className="glass-card h-28 animate-pulse rounded-2xl" />
          <div className="glass-card h-28 animate-pulse rounded-2xl" />
        </div>
        <div className="glass-card h-80 animate-pulse rounded-2xl" />
      </div>
    </div>
  );
}

async function AdminPageLoader() {
  await connection();
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    redirect("/");
  }

  const initialData = await getAdminDashboardData();

  return (
    <AdminDashboard
      adminEmail={user.email ?? ""}
      initialData={initialData}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<AdminPageSkeleton />}>
      <AdminPageLoader />
    </Suspense>
  );
}
