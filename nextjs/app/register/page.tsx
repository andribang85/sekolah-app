"use client";

import { useState } from "react";
import Link from "next/link";
import { register } from "../auth/actions";

export default function RegisterPage() {
  const [msg, setMsg] = useState<{type: "error" | "success", text: string} | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setMsg(null);
    const result = await register(formData);
    if (result?.error) setMsg({ type: "error", text: result.error });
    else if (result?.success) setMsg({ type: "success", text: result.success });
    setLoading(false);
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-indigo-50 px-4 py-8">
      <div className="max-w-md w-full">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white mb-4">
            <i className="ti ti-user-plus text-2xl"></i>
          </div>
          <h1 className="text-2xl font-semibold text-slate-800">Daftar Akun Baru</h1>
        </div>

        <form action={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6">
          {msg && (
            <div className={`mb-4 p-3 text-sm rounded-lg ${
              msg.type === "error" ? "bg-rose-50 border border-rose-200 text-rose-700" : "bg-green-50 border border-green-200 text-green-700"
            }`}>{msg.text}</div>
          )}

          <div className="mb-3">
            <label className="text-sm font-medium text-slate-700 mb-1 block">Nama Lengkap</label>
            <input type="text" name="full_name" required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>

          <div className="mb-3">
            <label className="text-sm font-medium text-slate-700 mb-1 block">Email</label>
            <input type="email" name="email" required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>

          <div className="mb-3">
            <label className="text-sm font-medium text-slate-700 mb-1 block">Password</label>
            <input type="password" name="password" required minLength={6}
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            <p className="text-xs text-slate-500 mt-1">Minimal 6 karakter</p>
          </div>

          <div className="mb-3">
            <label className="text-sm font-medium text-slate-700 mb-1 block">Peran</label>
            <select name="role" required
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500">
              <option value="guru">Guru</option>
              <option value="siswa">Siswa</option>
              <option value="ortu">Orang Tua</option>
              <option value="kepsek">Kepala Sekolah</option>
            </select>
          </div>

          <div className="mb-5">
            <label className="text-sm font-medium text-slate-700 mb-1 block">ID Sekolah</label>
            <input type="text" name="school_id" required
              defaultValue="11111111-1111-1111-1111-111111111111"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
            <p className="text-xs text-slate-500 mt-1">Minta kode sekolah ke admin</p>
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg font-medium">
            {loading ? "Memproses..." : "Daftar"}
          </button>

          <p className="text-center text-sm text-slate-500 mt-4">
            Sudah punya akun?{" "}
            <Link href="/login" className="text-indigo-600 hover:underline font-medium">Masuk di sini</Link>
          </p>
        </form>
      </div>
    </div>
  );
}
