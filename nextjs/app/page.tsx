import Link from "next/link";

export default function Home() {
  return (
    <div className="min-h-screen bg-gradient-to-br from-indigo-50 via-white to-indigo-50">
      <div className="max-w-6xl mx-auto px-6 py-20">
        <div className="text-center mb-16">
          <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-indigo-600 text-white mb-6">
            <i className="ti ti-school text-3xl"></i>
          </div>
          <h1 className="text-5xl font-bold text-slate-800 mb-4">
            Sistem Informasi Sekolah
          </h1>
          <p className="text-xl text-slate-600 mb-8 max-w-2xl mx-auto">
            Platform terintegrasi untuk absensi, jurnal mengajar, penilaian, dan laporan akademik
          </p>
          <div className="flex gap-3 justify-center">
            <Link href="/login" className="px-6 py-3 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg font-medium">
              Masuk ke Akun
            </Link>
            <Link href="/register" className="px-6 py-3 border border-slate-300 text-slate-700 hover:bg-white rounded-lg font-medium">
              Daftar Akun Baru
            </Link>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[
            { icon: "ti-user-check", title: "Absensi Guru", desc: "Check-in dengan lokasi & foto" },
            { icon: "ti-users", title: "Absensi Siswa", desc: "Cepat input per kelas" },
            { icon: "ti-notebook", title: "Jurnal Mengajar", desc: "Catat aktivitas harian" },
            { icon: "ti-clipboard-list", title: "Daftar Nilai", desc: "Kelola nilai & cetak rapor" },
          ].map(f => (
            <div key={f.title} className="bg-white rounded-xl p-5 border border-slate-200">
              <div className="w-10 h-10 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center mb-3">
                <i className={`ti ${f.icon} text-xl`}></i>
              </div>
              <h3 className="font-semibold text-slate-800 mb-1">{f.title}</h3>
              <p className="text-sm text-slate-500">{f.desc}</p>
            </div>
          ))}
        </div>

        <div className="mt-16 grid grid-cols-1 md:grid-cols-4 gap-4">
          {[
            { role: "Admin", icon: "ti-shield-lock", color: "bg-purple-100 text-purple-700" },
            { role: "Kepala Sekolah", icon: "ti-user-star", color: "bg-blue-100 text-blue-700" },
            { role: "Guru", icon: "ti-chalkboard", color: "bg-indigo-100 text-indigo-700" },
            { role: "Siswa & Ortu", icon: "ti-users", color: "bg-green-100 text-green-700" },
          ].map(r => (
            <div key={r.role} className="bg-white rounded-xl p-5 border border-slate-200 text-center">
              <div className={`w-12 h-12 rounded-full ${r.color} flex items-center justify-center mx-auto mb-2`}>
                <i className={`ti ${r.icon} text-xl`}></i>
              </div>
              <p className="font-medium text-slate-700">{r.role}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
