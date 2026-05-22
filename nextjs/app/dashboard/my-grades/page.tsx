import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function MyGradesPage() {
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
        <h2 className="text-2xl font-semibold text-slate-800">Nilai Saya</h2>
        <div className="mt-4 p-6 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
          Data siswa belum terhubung. Hubungi admin sekolah.
        </div>
      </div>
    );
  }

  const { data: grades } = await supabase
    .from("grades")
    .select("*, assessment:assessments(*, subject:subjects(name, kkm))")
    .eq("student_id", student.id);

  // Group by subject
  const bySubject: Record<string, any> = {};
  (grades || []).forEach((g: any) => {
    const subjName = g.assessment?.subject?.name || "-";
    const kkm = g.assessment?.subject?.kkm || 75;
    if (!bySubject[subjName]) bySubject[subjName] = { kkm, byType: { tugas: [], uh: [], uts: [], uas: [] } };
    const type = g.assessment?.type;
    if (bySubject[subjName].byType[type]) bySubject[subjName].byType[type].push(g);
  });

  const avgFor = (arr: any[]) => arr.length ? (arr.reduce((a, b) => a + Number(b.score), 0) / arr.length).toFixed(1) : "-";
  const finalScore = (subj: any) => {
    const t = Number(avgFor(subj.byType.tugas)) || 0;
    const u = Number(avgFor(subj.byType.uh)) || 0;
    const m = Number(avgFor(subj.byType.uts)) || 0;
    const a = Number(avgFor(subj.byType.uas)) || 0;
    const cnt = [t, u, m, a].filter(v => v > 0).length;
    if (cnt === 0) return "-";
    // Pembobotan sederhana: 20% tugas + 30% UH + 25% UTS + 25% UAS
    const total = (t * 0.2) + (u * 0.3) + (m * 0.25) + (a * 0.25);
    return total.toFixed(1);
  };

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Nilai Saya</h2>
          <p className="text-sm text-slate-500 mt-1">NIS: {student.nis} • Kelas: {(student.class as any)?.name}</p>
        </div>
        <Link href="/dashboard/report-card" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-file-text mr-1"></i>Cetak Rapor
        </Link>
      </div>

      {Object.keys(bySubject).length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
          <i className="ti ti-clipboard-list text-5xl"></i>
          <p className="mt-3">Belum ada nilai tercatat</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <table className="w-full text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="text-left p-3 font-medium text-slate-500">Mata Pelajaran</th>
                <th className="text-center p-3 font-medium text-slate-500">KKM</th>
                <th className="text-center p-3 font-medium text-slate-500">Tugas</th>
                <th className="text-center p-3 font-medium text-slate-500">UH</th>
                <th className="text-center p-3 font-medium text-slate-500">UTS</th>
                <th className="text-center p-3 font-medium text-slate-500">UAS</th>
                <th className="text-center p-3 font-medium text-slate-500 bg-indigo-50">Nilai Akhir</th>
                <th className="text-center p-3 font-medium text-slate-500">Status</th>
              </tr>
            </thead>
            <tbody>
              {Object.entries(bySubject).map(([name, subj]: any) => {
                const final = finalScore(subj);
                const finalNum = Number(final);
                const passed = finalNum >= subj.kkm;
                return (
                  <tr key={name} className="border-t border-slate-100">
                    <td className="p-3 text-slate-800 font-medium">{name}</td>
                    <td className="p-3 text-center text-slate-500">{subj.kkm}</td>
                    <td className="p-3 text-center text-slate-700">{avgFor(subj.byType.tugas)}</td>
                    <td className="p-3 text-center text-slate-700">{avgFor(subj.byType.uh)}</td>
                    <td className="p-3 text-center text-slate-700">{avgFor(subj.byType.uts)}</td>
                    <td className="p-3 text-center text-slate-700">{avgFor(subj.byType.uas)}</td>
                    <td className={`p-3 text-center font-bold bg-indigo-50 ${passed ? "text-green-700" : "text-rose-700"}`}>{final}</td>
                    <td className="p-3 text-center">
                      {final === "-" ? <span className="text-slate-400">-</span> :
                        <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                          passed ? "bg-green-100 text-green-700" : "bg-rose-100 text-rose-700"
                        }`}>{passed ? "Tuntas" : "Belum Tuntas"}</span>
                      }
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
