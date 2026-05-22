import { createClient } from "@/lib/supabase/server";
import Link from "next/link";

export default async function DashboardPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("*, school:schools(*)")
    .eq("id", user!.id)
    .single();

  const role = profile?.role;
  const today = new Date().toISOString().split("T")[0];

  // Stats berdasarkan role
  let stats: Array<{ icon: string; label: string; value: string | number; color: string }> = [];

  if (role === "guru") {
    const [att, journal, grades, schedules] = await Promise.all([
      supabase.from("teacher_attendance").select("id", { count: "exact", head: true }).eq("teacher_id", user!.id).eq("date", today),
      supabase.from("teaching_journals").select("id", { count: "exact", head: true }).eq("teacher_id", user!.id).gte("date", today.slice(0, 7) + "-01"),
      supabase.from("assessments").select("id", { count: "exact", head: true }).eq("teacher_id", user!.id),
      supabase.from("schedules").select("id", { count: "exact", head: true }).eq("teacher_id", user!.id),
    ]);
    stats = [
      { icon: "ti-user-check", label: "Absen Hari Ini", value: att.count ? "Sudah" : "Belum", color: att.count ? "green" : "amber" },
      { icon: "ti-notebook", label: "Jurnal Bulan Ini", value: journal.count || 0, color: "indigo" },
      { icon: "ti-clipboard-list", label: "Total Penilaian", value: grades.count || 0, color: "blue" },
      { icon: "ti-calendar", label: "Jadwal Mengajar", value: schedules.count || 0, color: "rose" },
    ];
  } else if (role === "kepsek" || role === "admin") {
    const [teachers, students, classes, journals] = await Promise.all([
      supabase.from("profiles").select("id", { count: "exact", head: true }).eq("school_id", profile?.school_id).eq("role", "guru"),
      supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", profile?.school_id),
      supabase.from("classes").select("id", { count: "exact", head: true }).eq("school_id", profile?.school_id),
      supabase.from("teaching_journals").select("id", { count: "exact", head: true }).gte("date", today.slice(0, 7) + "-01"),
    ]);
    stats = [
      { icon: "ti-chalkboard", label: "Total Guru", value: teachers.count || 0, color: "indigo" },
      { icon: "ti-users", label: "Total Siswa", value: students.count || 0, color: "blue" },
      { icon: "ti-school", label: "Total Kelas", value: classes.count || 0, color: "green" },
      { icon: "ti-notebook", label: "Jurnal Bulan Ini", value: journals.count || 0, color: "amber" },
    ];
  } else if (role === "siswa") {
    const { data: student } = await supabase.from("students").select("id").eq("profile_id", user!.id).single();
    if (student) {
      const [att, grades] = await Promise.all([
        supabase.from("student_attendance").select("id", { count: "exact", head: true }).eq("student_id", student.id).eq("status", "H").gte("date", today.slice(0, 7) + "-01"),
        supabase.from("grades").select("id", { count: "exact", head: true }).eq("student_id", student.id),
      ]);
      stats = [
        { icon: "ti-calendar-check", label: "Kehadiran Bulan Ini", value: att.count || 0, color: "green" },
        { icon: "ti-clipboard-list", label: "Nilai Tercatat", value: grades.count || 0, color: "blue" },
      ];
    }
  }

  // Pengumuman terbaru
  const { data: announcements } = await supabase
    .from("announcements")
    .select("*")
    .eq("school_id", profile?.school_id)
    .order("pinned", { ascending: false })
    .order("created_at", { ascending: false })
    .limit(3);

  const colors: Record<string, string> = {
    indigo: "bg-indigo-50 text-indigo-600",
    green: "bg-green-50 text-green-600",
    amber: "bg-amber-50 text-amber-600",
    rose: "bg-rose-50 text-rose-600",
    blue: "bg-blue-50 text-blue-600",
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">
          Selamat datang, {profile?.full_name?.split(",")[0]} 👋
        </h2>
        <p className="text-sm text-slate-500 mt-1">
          {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
        </p>
      </div>

      <div className={`grid gap-4 mb-6 ${stats.length === 2 ? "grid-cols-2" : "grid-cols-4"}`}>
        {stats.map((s, i) => (
          <div key={i} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-start justify-between">
              <div>
                <p className="text-sm text-slate-500">{s.label}</p>
                <p className="text-2xl font-semibold text-slate-800 mt-1">{s.value}</p>
              </div>
              <div className={`w-11 h-11 rounded-lg ${colors[s.color]} flex items-center justify-center`}>
                <i className={`ti ${s.icon} text-xl`}></i>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800">📢 Pengumuman</h3>
        </div>
        {!announcements || announcements.length === 0 ? (
          <p className="text-sm text-slate-400 text-center py-6">Belum ada pengumuman</p>
        ) : (
          <div className="space-y-3">
            {announcements.map(a => (
              <div key={a.id} className="p-3 bg-slate-50 rounded-lg border-l-4 border-indigo-500">
                <div className="flex items-center gap-2 mb-1">
                  {a.pinned && <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded">📌 Penting</span>}
                  <h4 className="font-medium text-slate-800">{a.title}</h4>
                </div>
                <p className="text-sm text-slate-600">{a.content}</p>
                <p className="text-xs text-slate-400 mt-2">
                  {new Date(a.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
