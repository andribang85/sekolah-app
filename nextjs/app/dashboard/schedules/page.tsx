"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

const DAYS = ["Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];

export default function SchedulesPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState("");
  const [schoolId, setSchoolId] = useState("");
  const [role, setRole] = useState("");
  const [schedules, setSchedules] = useState<any[]>([]);
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);

  const blank = {
    day_of_week: 1, start_time: "07:00", end_time: "08:30",
    class_id: "", subject_id: "", room: ""
  };
  const [form, setForm] = useState<any>(blank);

  useEffect(() => { init(); }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data: profile } = await supabase.from("profiles").select("school_id, role").eq("id", user.id).single();
    if (!profile) return;
    setSchoolId(profile.school_id);
    setRole(profile.role);

    const [s, c, sub] = await Promise.all([
      supabase.from("schedules")
        .select("*, subject:subjects(name), class:classes(name)")
        .eq("teacher_id", user.id)
        .order("day_of_week").order("start_time"),
      supabase.from("classes").select("*").eq("school_id", profile.school_id).order("name"),
      supabase.from("subjects").select("*").eq("school_id", profile.school_id).order("name"),
    ]);
    setSchedules(s.data || []);
    setClasses(c.data || []);
    setSubjects(sub.data || []);
    if (c.data?.[0]) setForm((f: any) => ({ ...f, class_id: c.data[0].id }));
    if (sub.data?.[0]) setForm((f: any) => ({ ...f, subject_id: sub.data[0].id }));
  }

  async function save() {
    const payload = {
      ...form, teacher_id: userId, school_id: schoolId,
      academic_year: "2025/2026", semester: "Ganjil"
    };
    let error;
    if (editingId) {
      ({ error } = await supabase.from("schedules").update(payload).eq("id", editingId));
    } else {
      ({ error } = await supabase.from("schedules").insert(payload));
    }
    if (error) { alert("Gagal: " + error.message); return; }
    setShowForm(false);
    setEditingId(null);
    setForm({ ...blank, class_id: classes[0]?.id, subject_id: subjects[0]?.id });
    init();
  }

  function edit(s: any) {
    setForm({
      day_of_week: s.day_of_week, start_time: s.start_time.slice(0, 5),
      end_time: s.end_time.slice(0, 5), class_id: s.class_id,
      subject_id: s.subject_id, room: s.room || ""
    });
    setEditingId(s.id);
    setShowForm(true);
  }

  async function remove(id: string) {
    if (!confirm("Hapus jadwal ini?")) return;
    await supabase.from("schedules").delete().eq("id", id);
    init();
  }

  const todayDow = new Date().getDay() === 0 ? 7 : new Date().getDay();

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Jadwal Mengajar</h2>
          <p className="text-sm text-slate-500 mt-1">Jadwal mengajar mingguan Anda</p>
        </div>
        <button onClick={() => { setForm({ ...blank, class_id: classes[0]?.id, subject_id: subjects[0]?.id }); setEditingId(null); setShowForm(true); }}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-plus mr-1"></i>Tambah Jadwal
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4 animate-slide">
          <h3 className="font-semibold text-slate-800 mb-4">{editingId ? "Edit" : "Tambah"} Jadwal</h3>
          <div className="grid grid-cols-3 gap-3 mb-4">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Hari</label>
              <select value={form.day_of_week} onChange={e => setForm({ ...form, day_of_week: Number(e.target.value) })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
                {DAYS.map((d, i) => <option key={i} value={i + 1}>{d}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Jam Mulai</label>
              <input type="time" value={form.start_time} onChange={e => setForm({ ...form, start_time: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Jam Selesai</label>
              <input type="time" value={form.end_time} onChange={e => setForm({ ...form, end_time: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Kelas</label>
              <select value={form.class_id} onChange={e => setForm({ ...form, class_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
                {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Mata Pelajaran</label>
              <select value={form.subject_id} onChange={e => setForm({ ...form, subject_id: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
                {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
              </select>
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Ruangan</label>
              <input value={form.room} onChange={e => setForm({ ...form, room: e.target.value })}
                placeholder="R-101"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowForm(false); setEditingId(null); }}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">Batal</button>
            <button onClick={save} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">Simpan</button>
          </div>
        </div>
      )}

      <div className="grid grid-cols-3 gap-3">
        {DAYS.map((day, idx) => {
          const dow = idx + 1;
          const daySchedules = schedules.filter(s => s.day_of_week === dow);
          const isToday = dow === todayDow;
          return (
            <div key={day} className={`bg-white rounded-xl border p-4 ${isToday ? "border-indigo-300 bg-indigo-50" : "border-slate-200"}`}>
              <div className="flex items-center justify-between mb-3">
                <h3 className={`font-semibold ${isToday ? "text-indigo-700" : "text-slate-800"}`}>{day}</h3>
                {isToday && <span className="px-2 py-0.5 bg-indigo-600 text-white text-xs rounded-md">Hari Ini</span>}
              </div>
              {daySchedules.length === 0 ? (
                <p className="text-xs text-slate-400 text-center py-6">Tidak ada jadwal</p>
              ) : (
                <div className="space-y-2">
                  {daySchedules.map(s => (
                    <div key={s.id} className="bg-white rounded-lg border border-slate-200 p-3">
                      <div className="flex items-start justify-between mb-1">
                        <p className="text-xs text-slate-500 font-medium">{s.start_time.slice(0, 5)} - {s.end_time.slice(0, 5)}</p>
                        <div className="flex gap-1">
                          <button onClick={() => edit(s)} className="text-slate-400 hover:text-indigo-600"><i className="ti ti-edit text-sm"></i></button>
                          <button onClick={() => remove(s.id)} className="text-slate-400 hover:text-rose-600"><i className="ti ti-trash text-sm"></i></button>
                        </div>
                      </div>
                      <p className="font-medium text-slate-800 text-sm">{s.subject?.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-xs px-2 py-0.5 bg-slate-100 text-slate-700 rounded">{s.class?.name}</span>
                        {s.room && <span className="text-xs text-slate-500">• {s.room}</span>}
                      </div>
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
