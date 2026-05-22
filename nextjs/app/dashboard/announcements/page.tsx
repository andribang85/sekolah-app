"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function AnnouncementsPage() {
  const supabase = createClient();
  const [items, setItems] = useState<any[]>([]);
  const [schoolId, setSchoolId] = useState("");
  const [userId, setUserId] = useState("");
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    title: "", content: "",
    target_role: ["guru", "siswa", "ortu"] as string[],
    pinned: false
  });

  useEffect(() => { init(); }, []);

  async function init() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUserId(user.id);

    const { data: me } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!me) return;
    setSchoolId(me.school_id);

    const { data } = await supabase
      .from("announcements").select("*")
      .eq("school_id", me.school_id)
      .order("pinned", { ascending: false })
      .order("created_at", { ascending: false });
    setItems(data || []);
  }

  async function save() {
    if (!form.title || !form.content) return;
    await supabase.from("announcements").insert({
      ...form, school_id: schoolId, author_id: userId
    });
    setForm({ title: "", content: "", target_role: ["guru", "siswa", "ortu"], pinned: false });
    setShowForm(false);
    init();
  }

  async function remove(id: string) {
    if (!confirm("Hapus pengumuman ini?")) return;
    await supabase.from("announcements").delete().eq("id", id);
    init();
  }

  function toggleTarget(role: string) {
    setForm(f => ({
      ...f,
      target_role: f.target_role.includes(role)
        ? f.target_role.filter(r => r !== role)
        : [...f.target_role, role]
    }));
  }

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Pengumuman</h2>
          <p className="text-sm text-slate-500 mt-1">Kirim pengumuman ke guru, siswa, atau ortu</p>
        </div>
        <button onClick={() => setShowForm(true)} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-plus mr-1"></i>Buat Pengumuman
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4 animate-slide">
          <h3 className="font-semibold text-slate-800 mb-4">Buat Pengumuman Baru</h3>
          <input value={form.title} onChange={e => setForm({ ...form, title: e.target.value })}
            placeholder="Judul pengumuman"
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm mb-3 focus:outline-none focus:border-indigo-500" />
          <textarea value={form.content} onChange={e => setForm({ ...form, content: e.target.value })}
            placeholder="Isi pengumuman..." rows={4}
            className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm mb-3 focus:outline-none focus:border-indigo-500" />
          <div className="mb-3">
            <p className="text-xs text-slate-500 mb-2">Tampilkan untuk:</p>
            <div className="flex gap-2">
              {["guru", "siswa", "ortu"].map(r => (
                <button key={r} onClick={() => toggleTarget(r)}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium border ${
                    form.target_role.includes(r) ? "bg-indigo-600 text-white border-indigo-600" : "bg-white text-slate-600 border-slate-200"
                  }`}>
                  {r.toUpperCase()}
                </button>
              ))}
            </div>
          </div>
          <label className="flex items-center gap-2 mb-4">
            <input type="checkbox" checked={form.pinned} onChange={e => setForm({ ...form, pinned: e.target.checked })} />
            <span className="text-sm text-slate-700">Pin (tampilkan di atas)</span>
          </label>
          <div className="flex gap-2 justify-end">
            <button onClick={() => setShowForm(false)} className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium">Batal</button>
            <button onClick={save} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">Kirim</button>
          </div>
        </div>
      )}

      <div className="space-y-3">
        {items.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
            <i className="ti ti-speakerphone text-5xl"></i>
            <p className="mt-3">Belum ada pengumuman</p>
          </div>
        ) : items.map(a => (
          <div key={a.id} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-start justify-between mb-2">
              <div className="flex items-center gap-2">
                {a.pinned && <span className="text-xs px-2 py-0.5 bg-amber-100 text-amber-700 rounded">📌 Pinned</span>}
                <h4 className="font-semibold text-slate-800">{a.title}</h4>
              </div>
              <button onClick={() => remove(a.id)} className="text-slate-400 hover:text-rose-600">
                <i className="ti ti-trash"></i>
              </button>
            </div>
            <p className="text-sm text-slate-700 whitespace-pre-wrap">{a.content}</p>
            <div className="flex items-center gap-2 mt-3 text-xs text-slate-500">
              <span>Target: {a.target_role?.join(", ")}</span>
              <span>•</span>
              <span>{new Date(a.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
