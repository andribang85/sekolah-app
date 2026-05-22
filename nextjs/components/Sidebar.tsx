"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { logout } from "@/app/auth/actions";
import type { UserRole } from "@/lib/types";

interface SidebarProps {
  role: UserRole;
  fullName: string;
  schoolName: string;
}

const MENUS: Record<UserRole, Array<{ href: string; icon: string; label: string }>> = {
  admin: [
    { href: "/dashboard", icon: "ti-layout-dashboard", label: "Dashboard" },
    { href: "/dashboard/users", icon: "ti-users", label: "Manajemen User" },
    { href: "/dashboard/classes", icon: "ti-school", label: "Kelas & Siswa" },
    { href: "/dashboard/subjects", icon: "ti-books", label: "Mata Pelajaran" },
    { href: "/dashboard/schedules", icon: "ti-calendar", label: "Jadwal" },
    { href: "/dashboard/reports", icon: "ti-chart-bar", label: "Laporan" },
    { href: "/dashboard/settings", icon: "ti-settings", label: "Pengaturan Sekolah" },
  ],
  kepsek: [
    { href: "/dashboard", icon: "ti-layout-dashboard", label: "Dashboard" },
    { href: "/dashboard/teacher-attendance", icon: "ti-user-check", label: "Absensi Guru" },
    { href: "/dashboard/journals", icon: "ti-notebook", label: "Jurnal Mengajar" },
    { href: "/dashboard/reports", icon: "ti-chart-bar", label: "Laporan" },
    { href: "/dashboard/announcements", icon: "ti-speakerphone", label: "Pengumuman" },
  ],
  guru: [
    { href: "/dashboard", icon: "ti-layout-dashboard", label: "Dashboard" },
    { href: "/dashboard/attendance/teacher", icon: "ti-user-check", label: "Absensi Saya" },
    { href: "/dashboard/attendance/student", icon: "ti-users", label: "Absensi Siswa" },
    { href: "/dashboard/journals", icon: "ti-notebook", label: "Jurnal Mengajar" },
    { href: "/dashboard/grades", icon: "ti-clipboard-list", label: "Daftar Nilai" },
    { href: "/dashboard/schedules", icon: "ti-calendar", label: "Jadwal Mengajar" },
    { href: "/dashboard/reports", icon: "ti-chart-bar", label: "Laporan" },
  ],
  siswa: [
    { href: "/dashboard", icon: "ti-layout-dashboard", label: "Dashboard" },
    { href: "/dashboard/my-attendance", icon: "ti-calendar-check", label: "Kehadiran Saya" },
    { href: "/dashboard/my-grades", icon: "ti-clipboard-list", label: "Nilai Saya" },
    { href: "/dashboard/my-schedule", icon: "ti-calendar", label: "Jadwal Pelajaran" },
    { href: "/dashboard/report-card", icon: "ti-file-text", label: "Rapor" },
  ],
  ortu: [
    { href: "/dashboard", icon: "ti-layout-dashboard", label: "Dashboard" },
    { href: "/dashboard/child-attendance", icon: "ti-calendar-check", label: "Kehadiran Anak" },
    { href: "/dashboard/child-grades", icon: "ti-clipboard-list", label: "Nilai Anak" },
    { href: "/dashboard/report-card", icon: "ti-file-text", label: "Rapor Anak" },
  ],
};

const ROLE_LABEL: Record<UserRole, string> = {
  admin: "Administrator",
  kepsek: "Kepala Sekolah",
  guru: "Guru",
  siswa: "Siswa",
  ortu: "Orang Tua",
};

export default function Sidebar({ role, fullName, schoolName }: SidebarProps) {
  const pathname = usePathname();
  const menus = MENUS[role] || [];

  return (
    <aside className="w-64 bg-white border-r border-slate-200 flex flex-col h-screen sticky top-0">
      <div className="p-5 border-b border-slate-200">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-indigo-500 to-indigo-600 flex items-center justify-center text-white">
            <i className="ti ti-school text-xl"></i>
          </div>
          <div className="min-w-0">
            <h1 className="font-semibold text-slate-800 text-sm truncate">Sistem Sekolah</h1>
            <p className="text-xs text-slate-500 truncate">{schoolName}</p>
          </div>
        </div>
      </div>

      <nav className="flex-1 p-3 overflow-y-auto">
        {menus.map(m => {
          const active = pathname === m.href || (m.href !== "/dashboard" && pathname.startsWith(m.href));
          return (
            <Link key={m.href} href={m.href}
              className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm mb-1 transition ${
                active ? "bg-indigo-50 text-indigo-700 font-medium" : "text-slate-600 hover:bg-slate-50"
              }`}>
              <i className={`ti ${m.icon} text-lg`}></i>
              {m.label}
            </Link>
          );
        })}
      </nav>

      <div className="p-3 border-t border-slate-200">
        <div className="flex items-center gap-3 p-2 mb-2">
          <div className="w-9 h-9 rounded-full bg-indigo-100 flex items-center justify-center text-indigo-700 font-medium text-sm">
            {fullName.charAt(0).toUpperCase()}
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-medium text-slate-800 truncate">{fullName}</p>
            <p className="text-xs text-slate-500 truncate">{ROLE_LABEL[role]}</p>
          </div>
        </div>
        <form action={logout}>
          <button type="submit" className="w-full flex items-center gap-2 px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 rounded-lg">
            <i className="ti ti-logout"></i>Keluar
          </button>
        </form>
      </div>
    </aside>
  );
}
