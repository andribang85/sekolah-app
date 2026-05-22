import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";
import Link from "next/link";

export default async function ChildGradesPage() {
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
        <h2 className="text-2xl font-semibold text-slate-800">Nilai Anak</h2>
        <div className="mt-4 p-6 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
          Belum ada data anak yang terhubung. Hubungi admin sekolah.
        </div>
      </div>
    );
  }

  const childIds = children.map(c => c.id);
  const { data: allGrades } = await supabase
    .from("grades")
    .select("*, assessment:assessments(*, subject:subjects(name, kkm))")
    .in("student_id", childIds);

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Nilai Anak</h2>
          <p className="text-sm text-slate-500 mt-1">Pantau perkembangan akademik anak Anda</p>
        </div>
        <Link href="/dashboard/report-card" className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-file-text mr-1"></i>Cetak Rapor
        </Link>
      </div>

      {children.map(child => {
        const childGrades = (allGrades || []).filter((g: any) => g.student_id === child.id);
        const bySubject: Record<string, any> = {};
        childGrades.forEach((g: any) => {
          const sName = g.assessment?.subject?.name;
          const kkm = g.assessment?.subject?.kkm || 75;
          if (!sName) return;
          if (!bySubject[sName]) bySubject[sName] = { kkm, tugas: [], uh: [], uts: [], uas: [] };
          const type = g.assessment?.type;
          if (bySubject[sName][type]) bySubject[sName][type].push(Number(g.score));
        });

        const avg = (arr: number[]) => arr.length ? (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(1) : "-";
        const final = (s: any) => {
          const t = Number(avg(s.tugas)) || 0, u = Number(avg(s.uh)) || 0;
          const m = Number(avg(s.uts)) || 0, a = Number(avg(s.uas)) || 0;
          const sum = (t * 0.2) + (u * 0.3) + (m * 0.25) + (a * 0.25);
          return sum > 0 ? sum.toFixed(1) : "-";
        };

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

            {Object.keys(bySubject).length === 0 ? (
              <p className="text-center py-8 text-slate-400">Belum ada nilai tercatat</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr>
                      <th className="text-left p-2 font-medium text-slate-500">Mata Pelajaran</th>
                      <th className="text-center p-2 font-medium text-slate-500">KKM</th>
                      <th className="text-center p-2 font-medium text-slate-500">Tugas</th>
                      <th className="text-center p-2 font-medium text-slate-500">UH</th>
                      <th className="text-center p-2 font-medium text-slate-500">UTS</th>
                      <th className="text-center p-2 font-medium text-slate-500">UAS</th>
                      <th className="text-center p-2 font-medium text-slate-500 bg-indigo-50">Nilai Akhir</th>
                    </tr>
                  </thead>
                  <tbody>
                    {Object.entries(bySubject).map(([name, s]: any) => {
                      const f = final(s);
                      const passed = f !== "-" && Number(f) >= s.kkm;
                      return (
                        <tr key={name} className="border-t border-slate-100">
                          <td className="p-2 font-medium text-slate-800">{name}</td>
                          <td className="p-2 text-center text-slate-500">{s.kkm}</td>
                          <td className="p-2 text-center">{avg(s.tugas)}</td>
                          <td className="p-2 text-center">{avg(s.uh)}</td>
                          <td className="p-2 text-center">{avg(s.uts)}</td>
                          <td className="p-2 text-center">{avg(s.uas)}</td>
                          <td className={`p-2 text-center font-bold bg-indigo-50 ${passed ? "text-green-700" : "text-rose-700"}`}>{f}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
