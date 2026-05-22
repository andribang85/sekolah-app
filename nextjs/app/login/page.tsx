"use client";

import { useState } from "react";
import Link from "next/link";
import { login } from "../auth/actions";

export default function LoginPage() {
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(formData: FormData) {
    setLoading(true);
    setError("");
    const result = await login(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-indigo-50 via-white to-indigo-50 px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-indigo-600 text-white mb-4">
            <i className="ti ti-school text-2xl"></i>
          </div>
          <h1 className="text-2xl font-semibold text-slate-800">Masuk ke Akun</h1>
          <p className="text-sm text-slate-500 mt-1">Sistem Informasi Sekolah</p>
        </div>

        <form action={handleSubmit} className="bg-white rounded-xl border border-slate-200 p-6 shadow-sm">
          {error && (
            <div className="mb-4 p-3 bg-rose-50 border border-rose-200 text-rose-700 text-sm rounded-lg">
              <i className="ti ti-alert-circle mr-1"></i>{error}
            </div>
          )}

          <div className="mb-4">
            <label className="text-sm font-medium text-slate-700 mb-1 block">Email</label>
            <input type="email" name="email" required
              placeholder="nama@sekolah.sch.id"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>

          <div className="mb-5">
            <label className="text-sm font-medium text-slate-700 mb-1 block">Password</label>
            <input type="password" name="password" required
              placeholder="••••••••"
              className="w-full px-3 py-2.5 border border-slate-200 rounded-lg text-sm focus:outline-none focus:border-indigo-500" />
          </div>

          <button type="submit" disabled={loading}
            className="w-full py-2.5 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg font-medium">
            {loading ? "Memproses..." : "Masuk"}
          </button>

          <p className="text-center text-sm text-slate-500 mt-4">
            Belum punya akun?{" "}
            <Link href="/register" className="text-indigo-600 hover:underline font-medium">Daftar di sini</Link>
          </p>
        </form>

        <p className="text-center text-xs text-slate-400 mt-6">
          <Link href="/" className="hover:text-slate-600">← Kembali ke beranda</Link>
        </p>
      </div>
    </div>
  );
}
