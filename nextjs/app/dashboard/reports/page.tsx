import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function ReportsPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("school_id, role, full_name")
    .eq("id", user.id)
    .single();

  if (!profile) redirect("/login");

  // Statistik global sekolah (untuk admin/kepsek)
  const isAdmin = profile.role === "admin" || profile.role === "kepsek";
  const monthStart = new Date().toISOString().slice(0, 7) + "-01";

  const [teachers, students, classes, journals, monthAtt] = await Promise.all([
    supabase.from("profiles").select("id", { count: "exact", head: true }).eq("school_id", profile.school_id).eq("role", "guru"),
    supabase.from("students").select("id", { count: "exact", head: true }).eq("school_id", profile.school_id),
    supabase.from("classes").select("id", { count: "exact", head: true }).eq("school_id", profile.school_id),
    supabase.from("teaching_journals").select("id", { count: "exact", head: true }).gte("date", monthStart),
    supabase.from("teacher_attendance").select("*").gte("date", monthStart),
  ]);

  // Rekap absensi guru bulan ini
  const { data: teachersData } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("school_id", profile.school_id)
    .eq("role", "guru")
    .eq("is_active", true)
    .order("full_name");

  const teacherStats = (teachersData || []).map(t => {
    const recs = monthAtt.data?.filter((a: any) => a.teacher_id === t.id) || [];
    return {
      ...t,
      hadir: recs.filter((r: any) => r.status === "hadir").length,
      terlambat: recs.filter((r: any) => r.status === "terlambat").length,
      total: recs.length,
    };
  });

  // Top performer kelas (rata-rata nilai tertinggi)
  const { data: allClasses } = await supabase
    .from("classes")
    .select("id, name")
    .eq("school_id", profile.school_id);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Laporan & Statistik</h2>
        <p className="text-sm text-slate-500 mt-1">Ringkasan data sekolah</p>
      </div>

      {isAdmin && (
        <>
          <div className="grid grid-cols-4 gap-3 mb-4">
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <i className="ti ti-chalkboard text-indigo-500"></i>
                <span className="text-xs text-slate-500">Guru Aktif</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{teachers.count || 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <i className="ti ti-users text-blue-500"></i>
                <span className="text-xs text-slate-500">Total Siswa</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{students.count || 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <i className="ti ti-school text-green-500"></i>
                <span className="text-xs text-slate-500">Kelas</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{classes.count || 0}</p>
            </div>
            <div className="bg-white border border-slate-200 rounded-lg p-4">
              <div className="flex items-center gap-2 mb-1">
                <i className="ti ti-notebook text-amber-500"></i>
                <span className="text-xs text-slate-500">Jurnal Bulan Ini</span>
              </div>
              <p className="text-2xl font-bold text-slate-800">{journals.count || 0}</p>
            </div>
          </div>

          <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4">
            <h3 className="font-semibold text-slate-800 mb-4">Rekap Absensi Guru Bulan Ini</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-slate-200 text-left text-slate-500">
                    <th className="pb-3 font-medium">Nama Guru</th>
                    <th className="pb-3 font-medium text-center">Hadir</th>
                    <th className="pb-3 font-medium text-center">Terlambat</th>
                    <th className="pb-3 font-medium text-center">Total</th>
                    <th className="pb-3 font-medium text-center">Persentase</th>
                  </tr>
                </thead>
                <tbody>
                  {teacherStats.map(t => {
                    const workingDays = 22; // estimasi
                    const pct = ((t.total / workingDays) * 100).toFixed(0);
                    return (
                      <tr key={t.id} className="border-b border-slate-100">
                        <td className="py-3 font-medium text-slate-800">{t.full_name}</td>
                        <td className="py-3 text-center text-green-700">{t.hadir}</td>
                        <td className="py-3 text-center text-amber-700">{t.terlambat}</td>
                        <td className="py-3 text-center text-slate-700 font-medium">{t.total}</td>
                        <td className="py-3 text-center">
                          <div className="flex items-center gap-2 justify-center">
                            <div className="w-20 h-1.5 bg-slate-100 rounded-full overflow-hidden">
                              <div className="h-full bg-indigo-500" style={{ width: `${Math.min(Number(pct), 100)}%` }} />
                            </div>
                            <span className="text-xs text-slate-500 w-10 text-right">{pct}%</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Daftar Kelas</h3>
        <div className="grid grid-cols-3 gap-3">
          {(allClasses || []).map(c => (
            <div key={c.id} className="p-3 border border-slate-200 rounded-lg flex items-center gap-2">
              <div className="w-9 h-9 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <i className="ti ti-school"></i>
              </div>
              <div>
                <p className="font-medium text-slate-800">{c.name}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
