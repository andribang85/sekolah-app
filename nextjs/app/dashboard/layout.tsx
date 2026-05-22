import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import Sidebar from "@/components/Sidebar";
import type { UserRole } from "@/lib/types";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  if (!user) redirect("/login");

  // Ambil profile + school
  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role, school:schools(name)")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  return (
    <div className="flex min-h-screen">
      <Sidebar
        role={profile.role as UserRole}
        fullName={profile.full_name}
        schoolName={(profile.school as any)?.name || "Sekolah"}
      />
      <main className="flex-1 p-8 overflow-x-hidden">
        {children}
      </main>
    </div>
  );
}
