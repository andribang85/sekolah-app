"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function SettingsPage() {
  const supabase = createClient();
  const [school, setSchool] = useState<any>({});
  const [msg, setMsg] = useState("");

  useEffect(() => { init(); }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: me } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!me) return;
    const { data } = await supabase.from("schools").select("*").eq("id", me.school_id).single();
    setSchool(data || {});
  }

  async function save() {
    const { error } = await supabase.from("schools").update({
      name: school.name, npsn: school.npsn, address: school.address,
      phone: school.phone, email: school.email,
      academic_year: school.academic_year, semester: school.semester,
    }).eq("id", school.id);
    if (error) { setMsg("❌ " + error.message); return; }
    setMsg("✅ Pengaturan tersimpan");
    setTimeout(() => setMsg(""), 3000);
  }

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Pengaturan Sekolah</h2>
        <p className="text-sm text-slate-500 mt-1">Atur informasi sekolah dan tahun ajaran</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-6 max-w-2xl">
        {msg && <div className="mb-4 p-3 bg-green-50 border border-green-200 text-green-700 text-sm rounded-lg">{msg}</div>}

        <div className="space-y-4">
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1 block">Nama Sekolah</label>
            <input value={school.name || ""} onChange={e => setSchool({ ...school, name: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1 block">NPSN</label>
            <input value={school.npsn || ""} onChange={e => setSchool({ ...school, npsn: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div>
            <label className="text-sm font-medium text-slate-700 mb-1 block">Alamat</label>
            <textarea value={school.address || ""} onChange={e => setSchool({ ...school, address: e.target.value })} rows={2}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Telepon</label>
              <input value={school.phone || ""} onChange={e => setSchool({ ...school, phone: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Email</label>
              <input value={school.email || ""} onChange={e => setSchool({ ...school, email: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Tahun Ajaran</label>
              <input value={school.academic_year || ""} onChange={e => setSchool({ ...school, academic_year: e.target.value })}
                placeholder="2025/2026"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 mb-1 block">Semester</label>
              <select value={school.semester || ""} onChange={e => setSchool({ ...school, semester: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
                <option value="Ganjil">Ganjil</option>
                <option value="Genap">Genap</option>
              </select>
            </div>
          </div>
        </div>

        <button onClick={save} className="mt-6 px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-device-floppy mr-1"></i>Simpan Pengaturan
        </button>
      </div>

      <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800 max-w-2xl">
        <p className="font-medium mb-2"><i className="ti ti-info-circle mr-1"></i>Kode Sekolah Anda</p>
        <p className="font-mono text-xs bg-white p-2 rounded select-all">{school.id || "-"}</p>
        <p className="mt-2 text-xs">Bagikan kode ini ke guru/siswa/ortu saat mereka mendaftar di halaman <code className="bg-white px-1 rounded">/register</code></p>
      </div>
    </div>
  );
}
