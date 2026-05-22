import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

export default async function TeacherAttendanceMonitorPage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user.id).single();
  if (!profile || !["admin", "kepsek"].includes(profile.role)) redirect("/dashboard");

  const today = new Date().toISOString().split("T")[0];
  const monthStart = today.slice(0, 7) + "-01";

  // Semua guru di sekolah
  const { data: teachers } = await supabase
    .from("profiles")
    .select("id, full_name, nip_nis")
    .eq("school_id", profile.school_id)
    .eq("role", "guru")
    .eq("is_active", true)
    .order("full_name");

  if (!teachers || teachers.length === 0) {
    return <div><h2 className="text-2xl font-semibold">Absensi Guru</h2><p className="mt-4 text-slate-500">Belum ada guru terdaftar.</p></div>;
  }

  const teacherIds = teachers.map(t => t.id);

  // Absensi hari ini
  const { data: todayAtt } = await supabase
    .from("teacher_attendance")
    .select("*")
    .in("teacher_id", teacherIds)
    .eq("date", today);

  // Absensi bulan ini
  const { data: monthAtt } = await supabase
    .from("teacher_attendance")
    .select("*")
    .in("teacher_id", teacherIds)
    .gte("date", monthStart);

  const presentToday = todayAtt?.length || 0;
  const absentToday = teachers.length - presentToday;
  const lateToday = todayAtt?.filter((a: any) => a.status === "terlambat").length || 0;

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Monitoring Absensi Guru</h2>
        <p className="text-sm text-slate-500 mt-1">{new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-4">
        <div className="bg-white border border-slate-200 rounded-lg p-4">
          <p className="text-sm text-slate-500">Total Guru</p>
          <p className="text-2xl font-bold text-slate-800 mt-1">{teachers.length}</p>
        </div>
        <div className="bg-green-50 border border-green-200 rounded-lg p-4">
          <p className="text-sm text-green-700">Sudah Absen</p>
          <p className="text-2xl font-bold text-green-800 mt-1">{presentToday}</p>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
          <p className="text-sm text-amber-700">Terlambat</p>
          <p className="text-2xl font-bold text-amber-800 mt-1">{lateToday}</p>
        </div>
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-4">
          <p className="text-sm text-rose-700">Belum Absen</p>
          <p className="text-2xl font-bold text-rose-800 mt-1">{absentToday}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Status Absensi Hari Ini</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="pb-3 font-medium">Nama Guru</th>
                <th className="pb-3 font-medium">NIP</th>
                <th className="pb-3 font-medium">Check In</th>
                <th className="pb-3 font-medium">Check Out</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Bulan Ini (Hadir)</th>
              </tr>
            </thead>
            <tbody>
              {teachers.map(t => {
                const today_rec: any = todayAtt?.find((a: any) => a.teacher_id === t.id);
                const month_hadir = monthAtt?.filter((a: any) => a.teacher_id === t.id).length || 0;
                const fmt = (iso: string) => iso ? new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" }) : "-";

                return (
                  <tr key={t.id} className="border-b border-slate-100">
                    <td className="py-3 font-medium text-slate-800">{t.full_name}</td>
                    <td className="py-3 text-slate-600">{t.nip_nis || "-"}</td>
                    <td className="py-3 text-slate-600">{today_rec ? fmt(today_rec.check_in) : "-"}</td>
                    <td className="py-3 text-slate-600">{today_rec ? fmt(today_rec.check_out) : "-"}</td>
                    <td className="py-3">
                      {!today_rec ? (
                        <span className="px-2 py-1 rounded-md text-xs font-medium bg-rose-100 text-rose-700">Belum Absen</span>
                      ) : today_rec.status === "hadir" ? (
                        <span className="px-2 py-1 rounded-md text-xs font-medium bg-green-100 text-green-700">Hadir</span>
                      ) : (
                        <span className="px-2 py-1 rounded-md text-xs font-medium bg-amber-100 text-amber-700">Terlambat</span>
                      )}
                    </td>
                    <td className="py-3 text-slate-700 font-medium">{month_hadir} hari</td>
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
