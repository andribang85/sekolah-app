"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function TeacherAttendancePage() {
  const supabase = createClient();
  const [user, setUser] = useState<any>(null);
  const [todayRecord, setTodayRecord] = useState<any>(null);
  const [history, setHistory] = useState<any[]>([]);
  const [note, setNote] = useState("");
  const [loading, setLoading] = useState(false);
  const [time, setTime] = useState("");

  const today = new Date().toISOString().split("T")[0];

  useEffect(() => {
    const updateTime = () => setTime(new Date().toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit", second: "2-digit" }));
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    loadData();
  }, []);

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;
    setUser(user);

    const { data: today_data } = await supabase
      .from("teacher_attendance")
      .select("*")
      .eq("teacher_id", user.id)
      .eq("date", today)
      .maybeSingle();
    setTodayRecord(today_data);

    const { data: hist } = await supabase
      .from("teacher_attendance")
      .select("*")
      .eq("teacher_id", user.id)
      .order("date", { ascending: false })
      .limit(30);
    setHistory(hist || []);
  }

  async function checkIn() {
    if (!user) return;
    setLoading(true);
    const now = new Date();
    const hour = now.getHours();
    const minute = now.getMinutes();
    const status = (hour < 7 || (hour === 7 && minute <= 15)) ? "hadir" : "terlambat";

    const { error } = await supabase.from("teacher_attendance").insert({
      teacher_id: user.id,
      date: today,
      check_in: now.toISOString(),
      status,
      note,
    });
    if (error) alert("Gagal: " + error.message);
    else { setNote(""); await loadData(); }
    setLoading(false);
  }

  async function checkOut() {
    if (!todayRecord) return;
    setLoading(true);
    const { error } = await supabase
      .from("teacher_attendance")
      .update({ check_out: new Date().toISOString() })
      .eq("id", todayRecord.id);
    if (error) alert("Gagal: " + error.message);
    else await loadData();
    setLoading(false);
  }

  const thisMonth = history.filter(r => r.date.startsWith(today.slice(0, 7)));
  const onTime = thisMonth.filter(r => r.status === "hadir").length;
  const late = thisMonth.filter(r => r.status === "terlambat").length;

  const formatTime = (iso: string) => new Date(iso).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" });

  return (
    <div>
      <div className="mb-6">
        <h2 className="text-2xl font-semibold text-slate-800">Absensi Guru</h2>
        <p className="text-sm text-slate-500 mt-1">Kelola kehadiran Anda di sekolah</p>
      </div>

      <div className="grid grid-cols-3 gap-4 mb-6">
        <div className="col-span-2 bg-white rounded-xl border border-slate-200 p-6">
          <div className="text-center mb-6">
            <p className="text-sm text-slate-500">
              {new Date().toLocaleDateString("id-ID", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}
            </p>
            <p className="text-5xl font-bold text-slate-800 mt-2 font-mono">{time}</p>
            <p className="text-xs text-slate-400 mt-1">Waktu Indonesia Barat</p>
          </div>

          {!todayRecord ? (
            <>
              <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="Catatan (opsional)"
                className="w-full px-4 py-2.5 border border-slate-200 rounded-lg text-sm mb-3 focus:outline-none focus:border-indigo-500" />
              <button onClick={checkIn} disabled={loading}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 disabled:bg-indigo-400 text-white rounded-lg font-medium">
                <i className="ti ti-login mr-2"></i>{loading ? "Memproses..." : "Check In Sekarang"}
              </button>
            </>
          ) : !todayRecord.check_out ? (
            <div>
              <div className="bg-green-50 border border-green-200 rounded-lg p-4 mb-3">
                <div className="flex items-center gap-2 text-green-800">
                  <i className="ti ti-circle-check text-xl"></i>
                  <p className="font-medium">Sudah Check In</p>
                </div>
                <p className="text-sm text-green-700 mt-1">
                  Check in pada {formatTime(todayRecord.check_in)} • Status: <strong>{todayRecord.status === "hadir" ? "Tepat Waktu" : "Terlambat"}</strong>
                </p>
              </div>
              <button onClick={checkOut} disabled={loading}
                className="w-full py-3 bg-rose-600 hover:bg-rose-700 disabled:bg-rose-400 text-white rounded-lg font-medium">
                <i className="ti ti-logout mr-2"></i>Check Out
              </button>
            </div>
          ) : (
            <div className="bg-slate-50 border border-slate-200 rounded-lg p-4">
              <p className="font-medium text-slate-800 mb-3"><i className="ti ti-check mr-2"></i>Absensi hari ini selesai</p>
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div><p className="text-slate-500">Check In</p><p className="font-medium text-slate-800">{formatTime(todayRecord.check_in)}</p></div>
                <div><p className="text-slate-500">Check Out</p><p className="font-medium text-slate-800">{formatTime(todayRecord.check_out)}</p></div>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-5">
          <h3 className="font-semibold text-slate-800 mb-4">Statistik Bulan Ini</h3>
          <div className="space-y-3">
            <div className="flex justify-between items-center p-3 bg-green-50 rounded-lg">
              <span className="text-sm text-green-800">Tepat Waktu</span>
              <span className="font-semibold text-green-800">{onTime}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-amber-50 rounded-lg">
              <span className="text-sm text-amber-800">Terlambat</span>
              <span className="font-semibold text-amber-800">{late}</span>
            </div>
            <div className="flex justify-between items-center p-3 bg-slate-50 rounded-lg">
              <span className="text-sm text-slate-700">Total Hadir</span>
              <span className="font-semibold text-slate-800">{thisMonth.length}</span>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 p-5">
        <h3 className="font-semibold text-slate-800 mb-4">Riwayat Absensi</h3>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-left text-slate-500">
                <th className="pb-3 font-medium">Tanggal</th>
                <th className="pb-3 font-medium">Check In</th>
                <th className="pb-3 font-medium">Check Out</th>
                <th className="pb-3 font-medium">Status</th>
                <th className="pb-3 font-medium">Catatan</th>
              </tr>
            </thead>
            <tbody>
              {history.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-8 text-slate-400">Belum ada riwayat</td></tr>
              ) : history.map(r => (
                <tr key={r.id} className="border-b border-slate-100">
                  <td className="py-3 text-slate-800">{new Date(r.date).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })}</td>
                  <td className="py-3 text-slate-600">{r.check_in ? formatTime(r.check_in) : "-"}</td>
                  <td className="py-3 text-slate-600">{r.check_out ? formatTime(r.check_out) : "-"}</td>
                  <td className="py-3">
                    <span className={`px-2 py-1 rounded-md text-xs font-medium ${
                      r.status === "hadir" ? "bg-green-100 text-green-700" :
                      r.status === "terlambat" ? "bg-amber-100 text-amber-700" :
                      "bg-rose-100 text-rose-700"
                    }`}>{r.status}</span>
                  </td>
                  <td className="py-3 text-slate-500">{r.note || "-"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
