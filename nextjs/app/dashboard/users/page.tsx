"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function UsersPage() {
  const supabase = createClient();
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => { loadUsers(); }, []);

  async function loadUsers() {
    setLoading(true);
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    const { data: me } = await supabase.from("profiles").select("school_id").eq("id", user.id).single();
    if (!me) return;

    const { data } = await supabase
      .from("profiles")
      .select("*")
      .eq("school_id", me.school_id)
      .order("role")
      .order("full_name");

    setUsers(data || []);
    setLoading(false);
  }

  async function toggleActive(id: string, current: boolean) {
    await supabase.from("profiles").update({ is_active: !current }).eq("id", id);
    loadUsers();
  }

  const filtered = users.filter(u => {
    if (filter !== "all" && u.role !== filter) return false;
    if (search && !u.full_name.toLowerCase().includes(search.toLowerCase())) return false;
    return true;
  });

  const roleLabel: any = { admin: "Admin", kepsek: "Kepsek", guru: "Guru", siswa: "Siswa", ortu: "Ortu" };
  const roleColor: any = {
    admin: "bg-purple-100 text-purple-700",
    kepsek: "bg-blue-100 text-blue-700",
    guru: "bg-indigo-100 text-indigo-700",
    siswa: "bg-green-100 text-green-700",
    ortu: "bg-amber-100 text-amber-700",
  };

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Manajemen User</h2>
        <p className="text-sm text-slate-500 mt-1">Kelola akun pengguna sekolah</p>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-4 mb-4">
        <div className="flex items-center gap-3">
          <input value={search} onChange={e => setSearch(e.target.value)} placeholder="Cari nama..."
            className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          <select value={filter} onChange={e => setFilter(e.target.value)}
            className="px-3 py-2 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
            <option value="all">Semua Role</option>
            <option value="admin">Admin</option>
            <option value="kepsek">Kepsek</option>
            <option value="guru">Guru</option>
            <option value="siswa">Siswa</option>
            <option value="ortu">Ortu</option>
          </select>
          <span className="text-sm text-slate-500">{filtered.length} user</span>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-slate-50">
            <tr className="text-left text-slate-500">
              <th className="p-3 font-medium">Nama</th>
              <th className="p-3 font-medium">Role</th>
              <th className="p-3 font-medium">NIP/NIS</th>
              <th className="p-3 font-medium">Status</th>
              <th className="p-3 font-medium text-right">Aksi</th>
            </tr>
          </thead>
          <tbody>
            {loading ? (
              <tr><td colSpan={5} className="p-6 text-center text-slate-400">Memuat...</td></tr>
            ) : filtered.length === 0 ? (
              <tr><td colSpan={5} className="p-6 text-center text-slate-400">Tidak ada user</td></tr>
            ) : filtered.map(u => (
              <tr key={u.id} className="border-t border-slate-100">
                <td className="p-3">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs font-medium">
                      {u.full_name?.charAt(0)}
                    </div>
                    <span className="font-medium text-slate-800">{u.full_name}</span>
                  </div>
                </td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded-md text-xs font-medium ${roleColor[u.role]}`}>{roleLabel[u.role]}</span>
                </td>
                <td className="p-3 text-slate-600">{u.nip_nis || "-"}</td>
                <td className="p-3">
                  <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                    u.is_active ? "bg-green-100 text-green-700" : "bg-slate-100 text-slate-600"
                  }`}>{u.is_active ? "Aktif" : "Non-aktif"}</span>
                </td>
                <td className="p-3 text-right">
                  <button onClick={() => toggleActive(u.id, u.is_active)}
                    className="text-xs text-indigo-600 hover:underline">
                    {u.is_active ? "Nonaktifkan" : "Aktifkan"}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 p-4 bg-blue-50 border border-blue-200 rounded-lg text-sm text-blue-800">
        <p className="font-medium mb-1"><i className="ti ti-info-circle mr-1"></i>Cara menambah user baru:</p>
        <p>User mendaftar sendiri di halaman <code className="bg-white px-1 rounded">/register</code> dengan kode sekolah Anda. Atau admin bisa undang langsung dari Supabase Dashboard → Authentication → Users.</p>
      </div>
    </div>
  );
}
