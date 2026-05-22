"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function GradesPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState("");
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [assessments, setAssessments] = useState<any[]>([]);
  const [grades, setGrades] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState("");
  const [selectedSubject, setSelectedSubject] = useState("");
  const [selectedType, setSelectedType] = useState<string>("tugas");
  const [showForm, setShowForm] = useState(false);
  const [newAssessment, setNewAssessment] = useState({ name: "", date: new Date().toISOString().split("T")[0] });
  const [scores, setScores] = useState<Record<string, string>>({});

  useEffect(() => { init(); }, []);
  useEffect(() => { if (selectedClass && selectedSubject) loadData(); }, [selectedClass, selectedSubject, selectedType]);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data: profile } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!profile) return;

    const [c, s] = await Promise.all([
      supabase.from("classes").select("*").eq("school_id", profile.school_id).order("name"),
      supabase.from("subjects").select("*").eq("school_id", profile.school_id).order("name"),
    ]);
    setClasses(c.data || []);
    setSubjects(s.data || []);
    if (c.data?.[0]) setSelectedClass(c.data[0].id);
    if (s.data?.[0]) setSelectedSubject(s.data[0].id);
  }

  async function loadData() {
    const [studentsData, assessmentsData] = await Promise.all([
      supabase.from("students").select("*, profile:profiles(full_name)").eq("class_id", selectedClass).order("nis"),
      supabase.from("assessments").select("*")
        .eq("class_id", selectedClass).eq("subject_id", selectedSubject).eq("type", selectedType)
        .order("date"),
    ]);
    setStudents(studentsData.data || []);
    setAssessments(assessmentsData.data || []);

    if (assessmentsData.data && assessmentsData.data.length > 0) {
      const ids = assessmentsData.data.map(a => a.id);
      const { data: g } = await supabase.from("grades").select("*").in("assessment_id", ids);
      setGrades(g || []);
    } else {
      setGrades([]);
    }
  }

  async function createAssessment() {
    if (!newAssessment.name) { alert("Nama tugas wajib diisi"); return; }

    const { data: ass, error: e1 } = await supabase.from("assessments").insert({
      teacher_id: userId,
      subject_id: selectedSubject,
      class_id: selectedClass,
      name: newAssessment.name,
      type: selectedType,
      date: newAssessment.date,
      semester: "Ganjil",
    }).select().single();

    if (e1) { alert("Gagal: " + e1.message); return; }

    const gradeRecords = students.map(s => ({
      assessment_id: ass.id,
      student_id: s.id,
      score: Number(scores[s.id]) || 0,
    }));
    const { error: e2 } = await supabase.from("grades").insert(gradeRecords);
    if (e2) { alert("Gagal insert nilai: " + e2.message); return; }

    setShowForm(false);
    setNewAssessment({ name: "", date: new Date().toISOString().split("T")[0] });
    setScores({});
    await loadData();
  }

  async function updateScore(gradeId: string, newScore: string) {
    const score = Number(newScore) || 0;
    await supabase.from("grades").update({ score }).eq("id", gradeId);
    setGrades(prev => prev.map(g => g.id === gradeId ? { ...g, score } : g));
  }

  async function deleteAssessment(id: string) {
    if (!confirm("Hapus penilaian ini beserta semua nilai siswanya?")) return;
    await supabase.from("assessments").delete().eq("id", id);
    await loadData();
  }

  const studentAvg = (studentId: string) => {
    const studentGrades = grades.filter(g => g.student_id === studentId);
    if (studentGrades.length === 0) return "-";
    const sum = studentGrades.reduce((a, b) => a + Number(b.score), 0);
    return (sum / studentGrades.length).toFixed(1);
  };

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Daftar Nilai</h2>
          <p className="text-sm text-slate-500 mt-1">Input dan kelola nilai siswa</p>
        </div>
        <button onClick={() => setShowForm(true)} disabled={students.length === 0}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-plus mr-1"></i>Tambah Penilaian
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4">
        <div className="grid grid-cols-3 gap-3">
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
            <label className="text-xs text-slate-500 mb-1 block">Jenis Penilaian</label>
            <select value={selectedType} onChange={e => setSelectedType(e.target.value)}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
              <option value="tugas">Tugas Harian</option>
              <option value="uh">Ulangan Harian</option>
              <option value="uts">UTS</option>
              <option value="uas">UAS</option>
              <option value="praktik">Praktik</option>
            </select>
          </div>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4 animate-slide">
          <h3 className="font-semibold text-slate-800 mb-4">Tambah Penilaian Baru</h3>
          <div className="grid grid-cols-2 gap-3 mb-4">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Nama Penilaian</label>
              <input value={newAssessment.name} onChange={e => setNewAssessment({ ...newAssessment, name: e.target.value })}
                placeholder="Contoh: Ulangan Bab 1"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Tanggal</label>
              <input type="date" value={newAssessment.date} onChange={e => setNewAssessment({ ...newAssessment, date: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
          <div className="mb-4 max-h-80 overflow-y-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50 sticky top-0">
                <tr>
                  <th className="text-left p-2 font-medium text-slate-500">No</th>
                  <th className="text-left p-2 font-medium text-slate-500">Nama Siswa</th>
                  <th className="text-left p-2 font-medium text-slate-500 w-32">Nilai (0-100)</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="p-2 text-slate-500">{i + 1}</td>
                    <td className="p-2 text-slate-800">{s.profile?.full_name}</td>
                    <td className="p-2">
                      <input type="number" min="0" max="100" value={scores[s.id] || ""}
                        onChange={e => setScores({ ...scores, [s.id]: e.target.value })}
                        className="w-full px-2 py-1 border border-slate-200 rounded text-sm focus:outline-none focus:border-indigo-500" />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">Batal</button>
            <button onClick={createAssessment} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">Simpan</button>
          </div>
        </div>
      )}

      {assessments.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
          <i className="ti ti-clipboard-list text-5xl"></i>
          <p className="mt-3">Belum ada penilaian untuk filter ini</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead className="bg-slate-50">
                <tr>
                  <th className="text-left p-3 font-medium text-slate-500">No</th>
                  <th className="text-left p-3 font-medium text-slate-500 min-w-[180px]">Nama Siswa</th>
                  {assessments.map(a => (
                    <th key={a.id} className="text-center p-3 font-medium text-slate-500 min-w-[100px]">
                      <div className="flex flex-col items-center">
                        <span>{a.name}</span>
                        <span className="text-[10px] text-slate-400 font-normal">{new Date(a.date).toLocaleDateString("id-ID", { day: "numeric", month: "short" })}</span>
                        <button onClick={() => deleteAssessment(a.id)} className="text-rose-400 hover:text-rose-600 text-xs mt-1">
                          <i className="ti ti-trash"></i>
                        </button>
                      </div>
                    </th>
                  ))}
                  <th className="text-center p-3 font-medium text-slate-500 bg-indigo-50">Rata-rata</th>
                </tr>
              </thead>
              <tbody>
                {students.map((s, i) => (
                  <tr key={s.id} className="border-t border-slate-100">
                    <td className="p-3 text-slate-500">{i + 1}</td>
                    <td className="p-3 text-slate-800 font-medium">{s.profile?.full_name}</td>
                    {assessments.map(a => {
                      const grade = grades.find(g => g.assessment_id === a.id && g.student_id === s.id);
                      return (
                        <td key={a.id} className="p-2">
                          {grade ? (
                            <input type="number" min="0" max="100" defaultValue={grade.score}
                              onBlur={e => updateScore(grade.id, e.target.value)}
                              className={`w-full px-2 py-1 border rounded text-sm text-center font-medium focus:outline-none focus:border-indigo-500 ${
                                Number(grade.score) >= 75 ? "border-green-200 text-green-700 bg-green-50" :
                                Number(grade.score) >= 60 ? "border-amber-200 text-amber-700 bg-amber-50" :
                                "border-rose-200 text-rose-700 bg-rose-50"
                              }`} />
                          ) : <span className="text-slate-300">-</span>}
                        </td>
                      );
                    })}
                    <td className="p-3 text-center font-semibold bg-indigo-50 text-indigo-800">{studentAvg(s.id)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
