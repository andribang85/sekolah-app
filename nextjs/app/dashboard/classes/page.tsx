"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ClassesPage() {
  const supabase = createClient();
  const [schoolId, setSchoolId] = useState("");
  const [classes, setClasses] = useState<any[]>([]);
  const [students, setStudents] = useState<any[]>([]);
  const [teachers, setTeachers] = useState<any[]>([]);
  const [selectedClass, setSelectedClass] = useState<string>("");

  // Form kelas baru
  const [newClass, setNewClass] = useState({ name: "", grade_level: 10 });

  // Form siswa baru
  const [showStudentForm, setShowStudentForm] = useState(false);
  const [newStudent, setNewStudent] = useState({ full_name: "", nis: "", nisn: "", gender: "L" });

  useEffect(() => { init(); }, []);
  useEffect(() => { if (selectedClass) loadStudents(); }, [selectedClass]);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: me } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!me) return;
    setSchoolId(me.school_id);

    const [c, t] = await Promise.all([
      supabase.from("classes").select("*, homeroom:profiles!classes_homeroom_teacher_id_fkey(full_name)").eq("school_id", me.school_id).order("name"),
      supabase.from("profiles").select("id, full_name").eq("school_id", me.school_id).eq("role", "guru"),
    ]);
    setClasses(c.data || []);
    setTeachers(t.data || []);
    if (c.data?.[0]) setSelectedClass(c.data[0].id);
  }

  async function loadStudents() {
    const { data } = await supabase
      .from("students")
      .select("*, profile:profiles!students_profile_id_fkey(full_name, gender)")
      .eq("class_id", selectedClass)
      .order("nis");
    setStudents(data || []);
  }

  async function createClass() {
    if (!newClass.name) return;
    await supabase.from("classes").insert({
      name: newClass.name, grade_level: newClass.grade_level,
      school_id: schoolId, academic_year: "2025/2026"
    });
    setNewClass({ name: "", grade_level: 10 });
    init();
  }

  async function deleteClass(id: string) {
    if (!confirm("Hapus kelas ini? Semua data siswa di dalamnya juga akan terhapus.")) return;
    await supabase.from("classes").delete().eq("id", id);
    init();
  }

  async function setHomeroom(classId: string, teacherId: string) {
    await supabase.from("classes").update({ homeroom_teacher_id: teacherId || null }).eq("id", classId);
    init();
  }

  // CATATAN: Untuk produksi, idealnya pendaftaran siswa lewat /register oleh siswa sendiri.
  // Di sini kita tambah siswa tanpa akun (placeholder NIS) - admin bisa link nanti
  async function addStudent() {
    if (!newStudent.full_name || !newStudent.nis) { alert("Nama dan NIS wajib diisi"); return; }

    // Insert ke students tanpa profile_id dulu (profile bisa di-link nanti saat siswa register)
    const { error } = await supabase.from("students").insert({
      school_id: schoolId,
      class_id: selectedClass,
      nis: newStudent.nis,
      nisn: newStudent.nisn || null,
    });

    if (error) { alert("Gagal: " + error.message); return; }

    // Buat placeholder profile note - sementara nama disimpan di NIS
    alert(`Siswa terdaftar dengan NIS ${newStudent.nis}. Untuk login, siswa perlu mendaftar di /register lalu admin link NIS-nya.`);
    setNewStudent({ full_name: "", nis: "", nisn: "", gender: "L" });
    setShowStudentForm(false);
    loadStudents();
  }

  async function removeStudent(id: string) {
    if (!confirm("Hapus siswa ini?")) return;
    await supabase.from("students").delete().eq("id", id);
    loadStudents();
  }

  const currentClass = classes.find(c => c.id === selectedClass);

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Kelas & Siswa</h2>
        <p className="text-sm text-slate-500 mt-1">Kelola data kelas dan siswa</p>
      </div>

      <div className="grid grid-cols-4 gap-4">
        {/* Daftar kelas */}
        <div className="col-span-1 bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-800 mb-3">Daftar Kelas</h3>
          <div className="space-y-1 mb-4 max-h-96 overflow-y-auto">
            {classes.map(c => (
              <button key={c.id} onClick={() => setSelectedClass(c.id)}
                className={`w-full text-left px-3 py-2 rounded-lg text-sm flex items-center justify-between ${
                  selectedClass === c.id ? "bg-indigo-100 text-indigo-700 font-medium" : "hover:bg-slate-50 text-slate-700"
                }`}>
                <span>{c.name}</span>
                <span className="text-xs text-slate-400">Kls {c.grade_level}</span>
              </button>
            ))}
          </div>
          <div className="border-t border-slate-200 pt-3 space-y-2">
            <input value={newClass.name} onChange={e => setNewClass({ ...newClass, name: e.target.value })}
              placeholder="Nama kelas (X IPA 3)"
              className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            <select value={newClass.grade_level} onChange={e => setNewClass({ ...newClass, grade_level: Number(e.target.value) })}
              className="w-full px-2 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
              <option value={10}>Kelas 10</option>
              <option value={11}>Kelas 11</option>
              <option value={12}>Kelas 12</option>
            </select>
            <button onClick={createClass} className="w-full px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
              <i className="ti ti-plus mr-1"></i>Tambah Kelas
            </button>
          </div>
        </div>

        {/* Detail kelas terpilih */}
        <div className="col-span-3 bg-white rounded-xl border border-slate-200 p-5">
          {!currentClass ? (
            <p className="text-center text-slate-400 py-12">Pilih kelas terlebih dahulu</p>
          ) : (
            <>
              <div className="flex items-center justify-between mb-4">
                <div>
                  <h3 className="font-semibold text-slate-800">{currentClass.name} ({students.length} siswa)</h3>
                  <p className="text-xs text-slate-500 mt-1">
                    Wali Kelas:{" "}
                    <select value={currentClass.homeroom_teacher_id || ""} onChange={e => setHomeroom(currentClass.id, e.target.value)}
                      className="border border-slate-200 rounded px-2 py-0.5 text-xs">
                      <option value="">— Pilih wali kelas —</option>
                      {teachers.map(t => <option key={t.id} value={t.id}>{t.full_name}</option>)}
                    </select>
                  </p>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => setShowStudentForm(true)} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
                    <i className="ti ti-plus mr-1"></i>Tambah Siswa
                  </button>
                  <button onClick={() => deleteClass(currentClass.id)} className="px-3 py-1.5 border border-rose-200 text-rose-600 rounded-lg text-sm font-medium hover:bg-rose-50">
                    <i className="ti ti-trash mr-1"></i>Hapus Kelas
                  </button>
                </div>
              </div>

              {showStudentForm && (
                <div className="bg-slate-50 border border-slate-200 rounded-lg p-4 mb-4">
                  <h4 className="font-medium text-slate-800 mb-3 text-sm">Tambah Siswa Baru</h4>
                  <div className="grid grid-cols-2 gap-2 mb-3">
                    <input placeholder="Nama lengkap" value={newStudent.full_name} onChange={e => setNewStudent({ ...newStudent, full_name: e.target.value })}
                      className="px-2 py-1.5 border border-slate-200 rounded text-sm focus:outline-none focus:border-indigo-500" />
                    <input placeholder="NIS" value={newStudent.nis} onChange={e => setNewStudent({ ...newStudent, nis: e.target.value })}
                      className="px-2 py-1.5 border border-slate-200 rounded text-sm focus:outline-none focus:border-indigo-500" />
                    <input placeholder="NISN (opsional)" value={newStudent.nisn} onChange={e => setNewStudent({ ...newStudent, nisn: e.target.value })}
                      className="px-2 py-1.5 border border-slate-200 rounded text-sm focus:outline-none focus:border-indigo-500" />
                    <select value={newStudent.gender} onChange={e => setNewStudent({ ...newStudent, gender: e.target.value })}
                      className="px-2 py-1.5 border border-slate-200 rounded text-sm focus:outline-none focus:border-indigo-500">
                      <option value="L">Laki-laki</option>
                      <option value="P">Perempuan</option>
                    </select>
                  </div>
                  <div className="flex gap-2 justify-end">
                    <button onClick={() => setShowStudentForm(false)} className="px-3 py-1.5 border border-slate-200 text-slate-600 rounded text-sm">Batal</button>
                    <button onClick={addStudent} className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded text-sm">Simpan</button>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="bg-slate-50">
                    <tr className="text-left text-slate-500">
                      <th className="p-2 font-medium w-12">No</th>
                      <th className="p-2 font-medium">NIS</th>
                      <th className="p-2 font-medium">Nama</th>
                      <th className="p-2 font-medium">L/P</th>
                      <th className="p-2 font-medium text-right">Aksi</th>
                    </tr>
                  </thead>
                  <tbody>
                    {students.length === 0 ? (
                      <tr><td colSpan={5} className="p-6 text-center text-slate-400">Belum ada siswa di kelas ini</td></tr>
                    ) : students.map((s, i) => (
                      <tr key={s.id} className="border-t border-slate-100">
                        <td className="p-2 text-slate-500">{i + 1}</td>
                        <td className="p-2 text-slate-700">{s.nis}</td>
                        <td className="p-2 font-medium text-slate-800">{s.profile?.full_name || <span className="text-amber-600 text-xs italic">Belum terhubung akun</span>}</td>
                        <td className="p-2 text-slate-600">{s.profile?.gender || "-"}</td>
                        <td className="p-2 text-right">
                          <button onClick={() => removeStudent(s.id)} className="text-rose-500 hover:text-rose-700">
                            <i className="ti ti-trash"></i>
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
