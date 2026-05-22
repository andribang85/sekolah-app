"use client";

import { useState, useEffect } from "react";
import { createClient } from "@/lib/supabase/client";

export default function ReportCardPage() {
  const supabase = createClient();
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => { loadData(); }, []);

  async function loadData() {
    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return;

    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();

    // Cari student: jika user adalah siswa, ambil profile_id-nya. Jika ortu, ambil parent_id-nya
    let studentQuery = supabase.from("students").select(`
      *, profile:profiles!students_profile_id_fkey(full_name, nip_nis),
      class:classes(name, grade_level),
      school:schools(name, address, npsn)
    `);

    if (profile?.role === "siswa") {
      studentQuery = studentQuery.eq("profile_id", user.id);
    } else if (profile?.role === "ortu") {
      studentQuery = studentQuery.eq("parent_id", user.id);
    }

    const { data: students } = await studentQuery;
    if (!students || students.length === 0) { setLoading(false); return; }

    const student = students[0];

    // Get grades
    const { data: grades } = await supabase
      .from("grades")
      .select("*, assessment:assessments(*, subject:subjects(name, kkm))")
      .eq("student_id", student.id);

    // Get attendance
    const { data: att } = await supabase
      .from("student_attendance")
      .select("status")
      .eq("student_id", student.id);

    // Get homeroom teacher
    const { data: cls } = await supabase
      .from("classes")
      .select("*, homeroom:profiles!classes_homeroom_teacher_id_fkey(full_name, nip_nis)")
      .eq("id", student.class_id)
      .single();

    setData({ student, grades, attendance: att, classData: cls });
    setLoading(false);
  }

  function printPDF() {
    window.print();
  }

  if (loading) return <p>Memuat data rapor...</p>;
  if (!data) {
    return (
      <div>
        <h2 className="text-2xl font-semibold text-slate-800">Rapor</h2>
        <div className="mt-4 p-6 bg-amber-50 border border-amber-200 rounded-xl text-amber-800">
          Data siswa tidak ditemukan.
        </div>
      </div>
    );
  }

  const { student, grades, attendance, classData } = data;

  // Group grades per subject
  const bySubject: Record<string, any> = {};
  (grades || []).forEach((g: any) => {
    const sName = g.assessment?.subject?.name;
    const kkm = g.assessment?.subject?.kkm || 75;
    if (!sName) return;
    if (!bySubject[sName]) bySubject[sName] = { kkm, tugas: [], uh: [], uts: [], uas: [] };
    const type = g.assessment?.type;
    if (bySubject[sName][type]) bySubject[sName][type].push(g.score);
  });

  const avg = (arr: number[]) => arr.length ? arr.reduce((a, b) => a + Number(b), 0) / arr.length : 0;
  const final = (s: any) => {
    const t = avg(s.tugas), u = avg(s.uh), m = avg(s.uts), a = avg(s.uas);
    return (t * 0.2) + (u * 0.3) + (m * 0.25) + (a * 0.25);
  };
  const predikat = (n: number) => {
    if (n >= 90) return "A (Sangat Baik)";
    if (n >= 80) return "B (Baik)";
    if (n >= 70) return "C (Cukup)";
    if (n >= 60) return "D (Kurang)";
    return "E (Sangat Kurang)";
  };

  const attStats = {
    H: attendance?.filter((a: any) => a.status === "H").length || 0,
    S: attendance?.filter((a: any) => a.status === "S").length || 0,
    I: attendance?.filter((a: any) => a.status === "I").length || 0,
    A: attendance?.filter((a: any) => a.status === "A").length || 0,
  };

  return (
    <div>
      <div className="flex justify-between items-center mb-4 print:hidden">
        <h2 className="text-2xl font-semibold text-slate-800">Rapor Siswa</h2>
        <button onClick={printPDF}
          className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-sm font-medium">
          <i className="ti ti-printer mr-1"></i>Cetak Rapor (PDF)
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-xl p-10 print:border-0 print:rounded-none print:p-12" id="raport">
        {/* Kop sekolah */}
        <div className="text-center border-b-4 border-double border-slate-800 pb-4 mb-6">
          <h1 className="text-2xl font-bold uppercase">{student.school?.name || "Sekolah"}</h1>
          {student.school?.address && <p className="text-sm">{student.school.address}</p>}
          {student.school?.npsn && <p className="text-xs text-slate-600">NPSN: {student.school.npsn}</p>}
        </div>

        <h2 className="text-xl font-bold text-center mb-6">LAPORAN HASIL BELAJAR SISWA</h2>

        {/* Data siswa */}
        <table className="w-full text-sm mb-6">
          <tbody>
            <tr>
              <td className="py-1 w-48">Nama Siswa</td><td className="py-1 w-4">:</td>
              <td className="py-1 font-semibold">{student.profile?.full_name}</td>
              <td className="py-1 w-32">Kelas</td><td className="py-1 w-4">:</td>
              <td className="py-1 font-semibold">{student.class?.name}</td>
            </tr>
            <tr>
              <td className="py-1">NIS / NISN</td><td className="py-1">:</td>
              <td className="py-1 font-semibold">{student.nis} / {student.nisn || "-"}</td>
              <td className="py-1">Semester</td><td className="py-1">:</td>
              <td className="py-1 font-semibold">Ganjil 2025/2026</td>
            </tr>
          </tbody>
        </table>

        {/* Tabel nilai */}
        <h3 className="font-semibold mb-2">A. Nilai Mata Pelajaran</h3>
        <table className="w-full text-sm border border-slate-300 mb-6">
          <thead className="bg-slate-100">
            <tr>
              <th className="border border-slate-300 p-2 text-center w-10">No</th>
              <th className="border border-slate-300 p-2 text-left">Mata Pelajaran</th>
              <th className="border border-slate-300 p-2 text-center w-16">KKM</th>
              <th className="border border-slate-300 p-2 text-center w-16">Tugas</th>
              <th className="border border-slate-300 p-2 text-center w-16">UH</th>
              <th className="border border-slate-300 p-2 text-center w-16">UTS</th>
              <th className="border border-slate-300 p-2 text-center w-16">UAS</th>
              <th className="border border-slate-300 p-2 text-center w-16">Akhir</th>
              <th className="border border-slate-300 p-2 text-center w-32">Predikat</th>
            </tr>
          </thead>
          <tbody>
            {Object.entries(bySubject).length === 0 ? (
              <tr><td colSpan={9} className="border border-slate-300 p-4 text-center text-slate-400">Belum ada data nilai</td></tr>
            ) : Object.entries(bySubject).map(([name, s]: any, i) => {
              const f = final(s);
              return (
                <tr key={name}>
                  <td className="border border-slate-300 p-2 text-center">{i + 1}</td>
                  <td className="border border-slate-300 p-2">{name}</td>
                  <td className="border border-slate-300 p-2 text-center">{s.kkm}</td>
                  <td className="border border-slate-300 p-2 text-center">{avg(s.tugas).toFixed(0) || "-"}</td>
                  <td className="border border-slate-300 p-2 text-center">{avg(s.uh).toFixed(0) || "-"}</td>
                  <td className="border border-slate-300 p-2 text-center">{avg(s.uts).toFixed(0) || "-"}</td>
                  <td className="border border-slate-300 p-2 text-center">{avg(s.uas).toFixed(0) || "-"}</td>
                  <td className="border border-slate-300 p-2 text-center font-bold">{f.toFixed(1)}</td>
                  <td className="border border-slate-300 p-2 text-center text-xs">{predikat(f)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>

        {/* Kehadiran */}
        <h3 className="font-semibold mb-2">B. Kehadiran</h3>
        <table className="w-full text-sm border border-slate-300 mb-6">
          <tbody>
            <tr>
              <td className="border border-slate-300 p-2 w-1/2">Hadir</td>
              <td className="border border-slate-300 p-2 font-semibold">{attStats.H} hari</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2">Sakit</td>
              <td className="border border-slate-300 p-2 font-semibold">{attStats.S} hari</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2">Izin</td>
              <td className="border border-slate-300 p-2 font-semibold">{attStats.I} hari</td>
            </tr>
            <tr>
              <td className="border border-slate-300 p-2">Tanpa Keterangan (Alpa)</td>
              <td className="border border-slate-300 p-2 font-semibold">{attStats.A} hari</td>
            </tr>
          </tbody>
        </table>

        {/* Tanda tangan */}
        <div className="grid grid-cols-2 gap-8 mt-12 text-sm">
          <div className="text-center">
            <p>Mengetahui,</p>
            <p>Orang Tua / Wali</p>
            <div className="h-20"></div>
            <p className="font-semibold border-t border-slate-400 pt-1">(.................................)</p>
          </div>
          <div className="text-center">
            <p>{new Date().toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" })}</p>
            <p>Wali Kelas</p>
            <div className="h-20"></div>
            <p className="font-semibold border-t border-slate-400 pt-1">{classData?.homeroom?.full_name || "(...........................)"}</p>
            {classData?.homeroom?.nip_nis && <p className="text-xs">NIP. {classData.homeroom.nip_nis}</p>}
          </div>
        </div>
      </div>

      <style jsx global>{`
        @media print {
          @page { size: A4; margin: 1cm; }
          body * { visibility: hidden; }
          #raport, #raport * { visibility: visible; }
          #raport { position: absolute; left: 0; top: 0; width: 100%; }
          aside, header, .print\\:hidden { display: none !important; }
        }
      `}</style>
    </div>
  );
}
