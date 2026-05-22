import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function ChildAttendancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: children } = await supabase
    .from("students")
    .select("id, nis, profile:profiles!students_profile_id_fkey(full_name), class:classes(name)")
    .eq("parent_id", user.id);

  if (!children || children.length === 0) {
    return (
      <div>
        <h2 className="text-2xl font-semibold text-slate-800">Kehadiran Anak</h2>
        <div className="mt-4 p-6 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
          Belum ada data anak yang terhubung dengan akun Anda. Hubungi admin sekolah.
        </div>
      </div>
    );
  }

  const childIds = children.map(c => c.id);
  const { data: allAtt } = await supabase
    .from("student_attendance")
    .select("*, subject:subjects(name)")
    .in("student_id", childIds)
    .order("date", { ascending: false })
    .limit(200);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Kehadiran Anak</h2>
        <p className="text-sm text-slate-500 mt-1">Pantau kehadiran anak Anda di sekolah</p>
      </div>

      {children.map(child => {
        const records = (allAtt || []).filter((a: any) => a.student_id === child.id);
        const stats = {
          H: records.filter((r: any) => r.status === "H").length,
          S: records.filter((r: any) => r.status === "S").length,
          I: records.filter((r: any) => r.status === "I").length,
          A: records.filter((r: any) => r.status === "A").length,
        };
        const total = stats.H + stats.S + stats.I + stats.A;
        const percent = total ? ((stats.H / total) * 100).toFixed(1) : "0";

        return (
          <div key={child.id} className="bg-white rounded-xl border border-slate-200 p-5 mb-4">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100">
              <div className="w-12 h-12 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-lg font-semibold">
                {(child.profile as any)?.full_name?.charAt(0)}
              </div>
              <div>
                <h3 className="font-semibold text-slate-800">{(child.profile as any)?.full_name}</h3>
                <p className="text-sm text-slate-500">NIS: {child.nis} • Kelas {(child.class as any)?.name}</p>
              </div>
            </div>

            <div className="grid grid-cols-5 gap-3 mb-4">
              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-3 text-center">
                <p className="text-xs text-indigo-700">% Hadir</p>
                <p className="text-2xl font-bold text-indigo-800">{percent}%</p>
              </div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-3 text-center">
                <p className="text-xs text-green-700">Hadir</p>
                <p className="text-2xl font-bold text-green-800">{stats.H}</p>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-center">
                <p className="text-xs text-blue-700">Sakit</p>
                <p className="text-2xl font-bold text-blue-800">{stats.S}</p>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 text-center">
                <p className="text-xs text-amber-700">Izin</p>
                <p className="text-2xl font-bold text-amber-800">{stats.I}</p>
              </div>
              <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 text-center">
                <p className="text-xs text-rose-700">Alpa</p>
                <p className="text-2xl font-bold text-rose-800">{stats.A}</p>
              </div>
            </div>

            <h4 className="font-medium text-slate-700 mb-2">Riwayat Terbaru</h4>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="text-left text-slate-500 border-b border-slate-200">
                    <th className="pb-2 font-medium">Tanggal</th>
                    <th className="pb-2 font-medium">Mata Pelajaran</th>
                    <th className="pb-2 font-medium">Status</th>
                    <th className="pb-2 font-medium">Keterangan</th>
                  </tr>
                </thead>
                <tbody>
                  {records.slice(0, 10).map((r: any) => {
                    const lbl: any = { H: "Hadir", S: "Sakit", I: "Izin", A: "Alpa" };
                    const cls: any = {
                      H: "bg-green-100 text-green-700", S: "bg-blue-100 text-blue-700",
                      I: "bg-amber-100 text-amber-700", A: "bg-rose-100 text-rose-700"
                    };
                    return (
                      <tr key={r.id} className="border-b border-slate-100">
                        <td className="py-2">{new Date(r.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</td>
                        <td className="py-2 text-slate-600">{r.subject?.name || "-"}</td>
                        <td className="py-2"><span className={`px-2 py-1 rounded-md text-xs font-medium ${cls[r.status]}`}>{lbl[r.status]}</span></td>
                        <td className="py-2 text-slate-500">{r.note || "-"}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        );
      })}
    </div>
  );
}
