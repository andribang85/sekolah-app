import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function MyAttendancePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: student } = await supabase
    .from("students")
    .select("id, nis, class:classes(name)")
    .eq("profile_id", user.id)
    .single();

  if (!student) {
    return (
      <div>
        <h2 className="text-2xl font-semibold text-slate-800">Kehadiran Saya</h2>
        <div className="mt-4 p-6 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
          Data siswa belum terhubung. Hubungi admin sekolah.
        </div>
      </div>
    );
  }

  const { data: records } = await supabase
    .from("student_attendance")
    .select("*, subject:subjects(name)")
    .eq("student_id", student.id)
    .order("date", { ascending: false })
    .limit(100);

  const stats = {
    H: records?.filter(r => r.status === "H").length || 0,
    S: records?.filter(r => r.status === "S").length || 0,
    I: records?.filter(r => r.status === "I").length || 0,
    A: records?.filter(r => r.status === "A").length || 0,
  };
  const total = stats.H + stats.S + stats.I + stats.A;
  const percent = total ? ((stats.H / total) * 100).toFixed(1) : "0";

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Kehadiran Saya</h2>
        <p className="text-sm text-slate-500 mt-1">NIS: {student.nis} • Kelas: {(student.class as any)?.name}</p>
      </div>

      <div className="grid grid-cols-5 gap-3 mb-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4 text-center col-span-1">
          <p className="text-xs text-slate-500">% Kehadiran</p>
          <p className="text-3xl font-bold text-indigo-600 mt-1">{percent}%</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 text-center">
          <p className="text-xs text-green-700">Hadir</p>
          <p className="text-3xl font-bold text-green-800">{stats.H}</p>
        </div>
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
          <p className="text-xs text-blue-700">Sakit</p>
          <p className="text-3xl font-bold text-blue-800">{stats.S}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4 text-center">
          <p className="text-xs text-amber-700">Izin</p>
          <p className="text-3xl font-bold text-amber-800">{stats.I}</p>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4 text-center">
          <p className="text-xs text-rose-700">Alpa</p>
          <p className="text-3xl font-bold text-rose-800">{stats.A}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Riwayat Kehadiran</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="pb-3 font-medium">Tanggal</th>
                <th className="pb-3 font-medium">Mata Pelajaran</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Keterangan</th>
              </tr>
            </thead>
            <tbody>
              {!records || records.length === 0 ? (
                <tr><td colSpan={4} className="text-center py-8 text-slate-400">Belum ada riwayat</td></tr>
              ) : records.map(r => {
                const sLabel: any = { H: "Hadir", S: "Sakit", I: "Izin", A: "Alpa" };
                const sColor: any = {
                  H: "bg-green-100 text-green-700",
                  S: "bg-blue-100 text-blue-700",
                  I: "bg-amber-100 text-amber-700",
                  A: "bg-rose-100 text-rose-700",
                };
                return (
                  <tr key={r.id} className="border-b border-slate-100">
                    <td className="py-3 text-slate-800">{new Date(r.date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                    <td className="py-3 text-slate-600">{(r.subject as any)?.name || "-"}</td>
                    <td className="py-3"><span className={`px-2 py-1 rounded-md text-xs font-medium ${sColor[r.status]}`}>{sLabel[r.status]}</span></td>
                    <td className="py-3 text-slate-500">{r.note || "-"}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
