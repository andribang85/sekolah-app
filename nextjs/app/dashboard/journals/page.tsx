"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function JournalsPage() {
  const supabase = createClient();
  const [userId, setUserId] = useState("");
  const [classes, setClasses] = useState<any[]>([]);
  const [subjects, setSubjects] = useState<any[]>([]);
  const [entries, setEntries] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [filterClass, setFilterClass] = useState("");

  const blank = {
    date: new Date().toISOString().split("T")[0],
    class_id: "", subject_id: "", hour_session: "", topic: "",
    sub_topic: "", method: "Ceramah & Diskusi", activity: "", notes: ""
  };
  const [form, setForm] = useState<any>(blank);

  useEffect(() => { init(); }, []);
  useEffect(() => { loadEntries(); }, [filterClass]);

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
    if (c.data?.[0]) setForm((f: any) => ({ ...f, class_id: c.data[0].id }));
    if (s.data?.[0]) setForm((f: any) => ({ ...f, subject_id: s.data[0].id }));
    await loadEntries();
  }

  async function loadEntries() {
    let q = supabase
      .from("teaching_journals")
      .select("*, subject:subjects(name), class:classes(name)")
      .order("date", { ascending: false });
    if (filterClass) q = q.eq("class_id", filterClass);
    const { data } = await q;
    setEntries(data || []);
  }

  async function save() {
    if (!form.topic) { alert("Topik wajib diisi"); return; }

    const payload = { ...form, teacher_id: userId };
    let error;
    if (editingId) {
      ({ error } = await supabase.from("teaching_journals").update(payload).eq("id", editingId));
    } else {
      ({ error } = await supabase.from("teaching_journals").insert(payload));
    }
    if (error) { alert("Gagal: " + error.message); return; }

    setShowForm(false);
    setEditingId(null);
    setForm({ ...blank, class_id: classes[0]?.id, subject_id: subjects[0]?.id });
    await loadEntries();
  }

  function edit(entry: any) {
    setForm({
      date: entry.date, class_id: entry.class_id, subject_id: entry.subject_id,
      hour_session: entry.hour_session || "", topic: entry.topic,
      sub_topic: entry.sub_topic || "", method: entry.method || "",
      activity: entry.activity || "", notes: entry.notes || ""
    });
    setEditingId(entry.id);
    setShowForm(true);
  }

  async function remove(id: string) {
    if (!confirm("Hapus jurnal ini?")) return;
    await supabase.from("teaching_journals").delete().eq("id", id);
    await loadEntries();
  }

  const formatDate = (iso: string) => new Date(iso).toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" });

  return (
    <div>
      <div className="flex justify-between items-start mb-6">
        <div>
          <h2 className="text-2xl font-semibold text-slate-800">Jurnal Mengajar</h2>
          <p className="text-sm text-slate-500 mt-1">Catat aktivitas mengajar harian Anda</p>
        </div>
        <button onClick={() => { setForm({ ...blank, class_id: classes[0]?.id, subject_id: subjects[0]?.id }); setEditingId(null); setShowForm(true); }}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-plus mr-1"></i>Tulis Jurnal
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-slate-200 p-5 mb-4 animate-slide">
          <h3 className="font-semibold text-slate-800 mb-4">{editingId ? "Edit" : "Tulis"} Jurnal</h3>
          <div className="grid grid-cols-3 gap-3 mb-3">
            <div>
              <label className="text-xs text-slate-500 mb-1 block">Tanggal</label>
              <input type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })}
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
              <label className="text-xs text-slate-500 mb-1 block">Jam Pelajaran</label>
              <input value={form.hour_session} onChange={e => setForm({ ...form, hour_session: e.target.value })}
                placeholder="Jam 1-2"
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
            <div className="col-span-2">
              <label className="text-xs text-slate-500 mb-1 block">Metode</label>
              <input value={form.method} onChange={e => setForm({ ...form, method: e.target.value })}
                className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            </div>
          </div>
          <div className="mb-3">
            <label className="text-xs text-slate-500 mb-1 block">Topik / Materi Pokok *</label>
            <input value={form.topic} onChange={e => setForm({ ...form, topic: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div className="mb-3">
            <label className="text-xs text-slate-500 mb-1 block">Sub Topik / Indikator</label>
            <input value={form.sub_topic} onChange={e => setForm({ ...form, sub_topic: e.target.value })}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div className="mb-3">
            <label className="text-xs text-slate-500 mb-1 block">Uraian Kegiatan</label>
            <textarea value={form.activity} onChange={e => setForm({ ...form, activity: e.target.value })} rows={3}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div className="mb-4">
            <label className="text-xs text-slate-500 mb-1 block">Catatan / Refleksi</label>
            <textarea value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} rows={2}
              className="w-full px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>
          <div className="flex gap-2 justify-end">
            <button onClick={() => { setShowForm(false); setEditingId(null); }}
              className="px-4 py-2 border border-slate-200 text-slate-600 rounded-lg text-sm font-medium hover:bg-slate-50">Batal</button>
            <button onClick={save} className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">Simpan</button>
          </div>
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <div className="flex items-center gap-3">
          <label className="text-sm text-slate-600">Filter kelas:</label>
          <select value={filterClass} onChange={e => setFilterClass(e.target.value)}
            className="px-3 py-1.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
            <option value="">Semua Kelas</option>
            {classes.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
          </select>
          <span className="text-sm text-slate-500 ml-auto">{entries.length} jurnal</span>
        </div>
      </div>

      <div className="space-y-3">
        {entries.length === 0 ? (
          <div className="bg-white rounded-xl border border-slate-200 p-12 text-center text-slate-400">
            <i className="ti ti-notebook text-5xl"></i>
            <p className="mt-3">Belum ada jurnal mengajar</p>
          </div>
        ) : entries.map(e => (
          <div key={e.id} className="bg-white rounded-xl border border-slate-200 p-5">
            <div className="flex items-start justify-between mb-3">
              <div>
                <div className="flex items-center gap-2 mb-1">
                  <span className="px-2 py-0.5 bg-indigo-100 text-indigo-700 text-xs rounded-md font-medium">{e.class?.name}</span>
                  <span className="px-2 py-0.5 bg-slate-100 text-slate-700 text-xs rounded-md font-medium">{e.subject?.name}</span>
                  {e.hour_session && <span className="text-xs text-slate-500">• {e.hour_session}</span>}
                </div>
                <h4 className="font-semibold text-slate-800">{e.topic}</h4>
                {e.sub_topic && <p className="text-sm text-slate-600 mt-0.5">{e.sub_topic}</p>}
              </div>
              <div className="flex gap-1">
                <button onClick={() => edit(e)} className="p-1.5 text-slate-400 hover:text-indigo-600 hover:bg-indigo-50 rounded"><i className="ti ti-edit"></i></button>
                <button onClick={() => remove(e.id)} className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded"><i className="ti ti-trash"></i></button>
              </div>
            </div>
            <div className="text-xs text-slate-500 mb-2">
              <i className="ti ti-calendar mr-1"></i>{formatDate(e.date)}
              {e.method && <><span className="mx-2">•</span><i className="ti ti-bulb mr-1"></i>{e.method}</>}
            </div>
            {e.activity && (
              <div className="mt-3 p-3 bg-slate-50 rounded-lg">
                <p className="text-xs font-medium text-slate-500 mb-1">KEGIATAN</p>
                <p className="text-sm text-slate-700">{e.activity}</p>
              </div>
            )}
            {e.notes && (
              <div className="mt-2 p-3 bg-amber-50 rounded-lg">
                <p className="text-xs font-medium text-amber-700 mb-1">CATATAN</p>
                <p className="text-sm text-amber-900">{e.notes}</p>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
