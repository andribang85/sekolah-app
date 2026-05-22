import { createClient } from "@/lib/supabase/server";
import { redirect } from "next/navigation";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default async function MySchedulePage() {
  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: student } = await supabase
    .from("students")
    .select("id, class_id, class:classes(name)")
    .eq("profile_id", user.id)
    .single();

  if (!student?.class_id) {
    return (
      <div>
        <h2 className="text-2xl font-semibold text-slate-800">Jadwal Pelajaran</h2>
        <div className="mt-4 p-6 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
          Anda belum terdaftar di kelas manapun.
        </div>
      </div>
    );
  }

  const { data: schedules } = await supabase
    .from("schedules")
    .select("*, subject:subjects(name), teacher:profiles!schedules_teacher_id_fkey(full_name)")
    .eq("class_id", student.class_id)
    .order("day_of_week").order("start_time");

  const todayDow = new Date().getDay() === 0 ? 7 : new Date().getDay();

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Jadwal Pelajaran</h2>
        <p className="text-sm text-slate-500 mt-1">Kelas {(student.class as any)?.name}</p>
      </div>

      <div className="grid grid-cols-3 gap-3">
        {DAYS.map((day, idx) => {
          const dow = idx + 1;
          const dayList = (schedules || []).filter((s: any) => s.day_of_week === dow);
          const isToday = dow === todayDow;
          return (
            <div key={day} className={`bg-white rounded-xl border p-4 ${isToday ? "border-indigo-300 bg-indigo-50" : "border-slate-200"}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className={`font-semibold ${isToday ? "text-indigo-700" : "text-slate-800"}`}>{day}</h3>
                {isToday && <span className="px-2 py-0.5 bg-indigo-600 text-white text-xs rounded-md">Hari Ini</span>}
              </div>
              {dayList.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">Tidak ada jadwal</p>
              ) : (
                <div className="space-y-2">
                  {dayList.map((s: any) => (
                    <div key={s.id} className="bg-white rounded-lg border border-slate-200 p-3">
                      <p className="text-xs text-slate-500 font-medium mb-1">{s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)}</p>
                      <p className="font-medium text-slate-800 text-sm">{s.subject?.name}</p>
                      <p className="text-xs text-slate-500 mt-1">{s.teacher?.full_name}</p>
                      {s.room && <p className="text-xs text-slate-400">{s.room}</p>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
