export type UserRole = "admin" | "kepsek" | "guru" | "siswa" | "ortu";

export type AttendanceStatus = "H" | "S" | "I" | "A";
export type TeacherAttStatus = "hadir" | "terlambat" | "izin" | "sakit" | "alpa" | "dinas_luar";
export type AssessmentType = "tugas" | "uh" | "uts" | "uas" | "praktik";

export interface School {
  id: string;
  name: string;
  npsn?: string;
  address?: string;
  phone?: string;
  email?: string;
  academic_year: string;
  semester: string;
}

export interface Profile {
  id: string;
  school_id: string;
  role: UserRole;
  full_name: string;
  nip_nis?: string;
  phone?: string;
  avatar_url?: string;
  gender?: "L" | "P";
  is_active: boolean;
}

export interface Subject {
  id: string;
  school_id: string;
  code: string;
  name: string;
  kkm: number;
}

export interface Class {
  id: string;
  school_id: string;
  name: string;
  grade_level: number;
  homeroom_teacher_id?: string;
  academic_year: string;
}

export interface Student {
  id: string;
  profile_id?: string;
  school_id: string;
  class_id?: string;
  nis: string;
  nisn?: string;
  parent_id?: string;
  profile?: Profile;
  class?: Class;
}

export interface Schedule {
  id: string;
  school_id: string;
  teacher_id: string;
  subject_id: string;
  class_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
  room?: string;
  subject?: Subject;
  class?: Class;
}

export interface TeacherAttendance {
  id: string;
  teacher_id: string;
  date: string;
  check_in?: string;
  check_out?: string;
  status: TeacherAttStatus;
  note?: string;
}

export interface StudentAttendance {
  id: string;
  student_id: string;
  class_id: string;
  subject_id?: string;
  teacher_id?: string;
  date: string;
  status: AttendanceStatus;
  note?: string;
  student?: Student;
}

export interface TeachingJournal {
  id: string;
  teacher_id: string;
  subject_id: string;
  class_id: string;
  date: string;
  hour_session?: string;
  topic: string;
  sub_topic?: string;
  method?: string;
  activity?: string;
  notes?: string;
  subject?: Subject;
  class?: Class;
}

export interface Assessment {
  id: string;
  teacher_id: string;
  subject_id: string;
  class_id: string;
  name: string;
  type: AssessmentType;
  date: string;
  max_score: number;
  weight: number;
  semester: string;
}

export interface Grade {
  id: string;
  assessment_id: string;
  student_id: string;
  score: number;
  note?: string;
  student?: Student;
  assessment?: Assessment;
}
