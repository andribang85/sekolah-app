"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SubjectsPage() {
  const supabase = createClient();
  const [subjects, setSubjects] = useState<any[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [form, setForm] = useState({ code: "", name: "", kkm: 75 });

  useEffect(() => { init(); }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: me } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!me) return;
    setSchoolId(me.school_id);
    const { data } = await supabase.from("subjects").select("*").eq("school_id", me.school_id).order("name");
    setSubjects(data || []);
  }

  async function addSubject() {
    if (!form.code || !form.name) return;
    const { error } = await supabase.from("subjects").insert({ ...form, school_id: schoolId });
    if (error) { alert("Gagal: " + error.message); return; }
    setForm({ code: "", name: "", kkm: 75 });
    init();
  }

  async function updateKkm(id: string, kkm: number) {
    await supabase.from("subjects").update({ kkm }).eq("id", id);
    init();
  }

  async function remove(id: string) {
    if (!confirm("Hapus mata pelajaran ini?")) return;
    await supabase.from("subjects").delete().eq("id", id);
    init();
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Mata Pelajaran</h2>
        <p className="text-sm text-slate-500 mt-1">Kelola mata pelajaran dan nilai KKM</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <div className="grid grid-cols-4 gap-2">
          <input placeholder="Kode (MTK)" value={form.code} onChange={e => setForm({ ...form, code: e.target.value.toUpperCase() })}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          <input placeholder="Nama (Matematika)" value={form.name} onChange={e => setForm({ ...form, name: e.target.value })}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          <input type="number" placeholder="KKM" value={form.kkm} onChange={e => setForm({ ...form, kkm: Number(e.target.value) })}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          <button onClick={addSubject} className="px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
            <i className="ti ti-plus mr-1"></i>Tambah
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr className="text-left text-slate-500">
              <th className="p-3 font-medium w-24">Kode</th>
              <th className="p-3 font-medium">Nama Mata Pelajaran</th>
              <th className="p-3 font-medium w-32">KKM</th>
              <th className="p-3 font-medium w-24 text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {subjects.length === 0 ? (
              <tr><td colSpan={4} className="p-6 text-center text-slate-400">Belum ada mata pelajaran</td></tr>
            ) : subjects.map(s => (
              <tr key={s.id} className="border-t border-slate-100">
                <td className="p-3 font-mono text-slate-600">{s.code}</td>
                <td className="p-3 font-medium text-slate-800">{s.name}</td>
                <td className="p-3">
                  <input type="number" defaultValue={s.kkm} onBlur={e => updateKkm(s.id, Number(e.target.value))}
                    className="w-20 px-2 py-1 border border-slate-200 rounded text-sm" />
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => remove(s.id)} className="text-rose-500 hover:text-rose-700">
                    <i className="ti ti-trash"></i>
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
