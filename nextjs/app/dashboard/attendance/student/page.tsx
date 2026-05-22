"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function StudentAttendancePage() {
  const supabase = createClient();
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedDate, setSelectedDate] = useState(new Date().toISOString().split("T")[0]);
  const [attendance, setAttendance] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [userId, setUserId] = useState("");

  useEffect(() => { init(); }, []);
  useEffect(() => { if (selectedClass) loadStudents(); }, [selectedClass, selectedDate, selectedSubject]);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data: profile } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!profile) return;

    const [classesData, subjectsData] = await Promise.all([
      supabase.from("classes").select("*").eq("school_id", profile.school_id).order("name"),
      supabase.from("subjects").select("*").eq("school_id", profile.school_id).order("name"),
    ]);
    setClasses(classesData.data || []);
    setSubjects(subjectsData.data || []);
    if (classesData.data?.[0]) setSelectedClass(classesData.data[0].id);
    if (subjectsData.data?.[0]) setSelectedSubject(subjectsData.data[0].id);
  }

  async function loadStudents() {
    const { data: studentsData } = await supabase
      .from("students")
      .select("*, profile:profiles(full_name)")
      .eq("class_id", selectedClass)
      .order("nis");

    setStudents(studentsData || []);

    // Load existing attendance
    const { data: existing } = await supabase
      .from("student_attendance")
      .select("*")
      .eq("class_id", selectedClass)
      .eq("date", selectedDate)
      .eq("subject_id", selectedSubject);

    const map: Record<string, string> = {};
    (studentsData || []).forEach((s: any) => {
      const found = existing?.find((e: any) => e.student_id === s.id);
      map[s.id] = found?.status || "H";
    });
    setAttendance(map);
  }

  function setStatus(studentId: string, status: string) {
    setAttendance(prev => ({ ...prev, [studentId]: status }));
  }

  function setAll(status: string) {
    const map: Record<string, string> = {};
    students.forEach(s => map[s.id] = status);
    setAttendance(map);
  }

  async function save() {
    setLoading(true);
    // Hapus dulu yang lama
    await supabase
      .from("student_attendance")
      .delete()
      .eq("class_id", selectedClass)
      .eq("date", selectedDate)
      .eq("subject_id", selectedSubject);

    // Insert baru
    const records = students.map(s => ({
      student_id: s.id,
      class_id: selectedClass,
      subject_id: selectedSubject,
      teacher_id: userId,
      date: selectedDate,
      status: attendance[s.id] || "H",
    }));

    const { error } = await supabase.from("student_attendance").insert(records);
    if (error) alert("Gagal menyimpan: " + error.message);
    else alert("Absensi berhasil disimpan!");
    setLoading(false);
  }

  const stats = {
    H: Object.values(attendance).filter(v => v === "H").length,
    S: Object.values(attendance).filter(v => v === "S").length,
    I: Object.values(attendance).filter(v => v === "I").length,
    A: Object.values(attendance).filter(v => v === "A").length,
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Absensi Siswa</h2>
        <p className="text-sm text-slate-500 mt-1">Catat kehadiran siswa per kelas dan mata pelajaran</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4">
        <div className="grid grid-cols-4 gap-3">
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Kelas</label>
            <select value={selectedClass} onChange={e => setSelectedClass(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
              {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Mata Pelajaran</label>
            <select value={selectedSubject} onChange={e => setSelectedSubject(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
              {subjects.map(s => <option key={s.id} value={s.id}>{s.name}</option>)}
            </select>
          </div>
          <div>
            <label className="text-xs text-slate-500 mb-1 block">Tanggal</label>
            <input type="date" value={selectedDate} onChange={e => setSelectedDate(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div className="flex items-end">
            <button onClick={() => setAll("H")} className="w-full px-3 py-2 bg-green-50 text-green-700 border border-green-200 rounded-lg text-sm font-medium hover:bg-green-100">
              Semua Hadir
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-3 mb-4">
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

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold text-slate-800">Daftar Siswa ({students.length})</h3>
          <button onClick={save} disabled={loading || students.length === 0}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-sm font-medium">
            <i className="ti ti-device-floppy mr-1"></i>{loading ? "Menyimpan..." : "Simpan Absensi"}
          </button>
        </div>

        {students.length === 0 ? (
          <p className="text-center py-12 text-slate-400">Belum ada siswa di kelas ini</p>
        ) : (
          <div className="space-y-2">
            {students.map((s, i) => (
              <div key={s.id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-sm font-medium">
                  {i + 1}
                </div>
                <div className="flex-1">
                  <p className="font-medium text-slate-800 text-sm">{s.profile?.full_name || "—"}</p>
                  <p className="text-xs text-slate-500">NIS: {s.nis}</p>
                </div>
                <div className="flex gap-1">
                  {[
                    { key: "H", label: "H", active: "bg-green-600 text-white" },
                    { key: "S", label: "S", active: "bg-blue-600 text-white" },
                    { key: "I", label: "I", active: "bg-amber-600 text-white" },
                    { key: "A", label: "A", active: "bg-rose-600 text-white" },
                  ].map(opt => (
                    <button key={opt.key} onClick={() => setStatus(s.id, opt.key)}
                      className={`px-3 py-1.5 rounded-md text-xs font-medium ${
                        attendance[s.id] === opt.key ? opt.active : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-100"
                      }`}>
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
