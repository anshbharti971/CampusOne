import { LayoutDashboard, Building2, Users, GraduationCap, BookOpen, CalendarDays, Megaphone, ClipboardCheck, FileText, ListChecks, Bot, ScrollText, Layers, Library, Award, LifeBuoy, UserCog, Upload, Clock, Settings } from 'lucide-react';
const r = (key) => `/app/r/${key}`;
export const NAV = {
  platform: [
    { label: 'Dashboard', to: '/app', icon: LayoutDashboard }, { label: 'Colleges', to: r('colleges'), icon: Building2 },
    { label: 'Students', to: r('students'), icon: GraduationCap }, { label: 'Faculty', to: r('faculty'), icon: UserCog },
    { label: 'Announcements', to: r('announcements'), icon: Megaphone }, { label: 'Support requests', to: r('tickets'), icon: LifeBuoy },
    { label: 'Activity logs', to: r('logs'), icon: ScrollText }, { label: 'Settings', to: '/app/profile', icon: Settings }],
  college: [
    { label: 'Dashboard', to: '/app', icon: LayoutDashboard }, { label: 'Departments', to: r('departments'), icon: Layers },
    { label: 'Courses', to: r('courses'), icon: Library }, { label: 'Subjects', to: r('subjects'), icon: BookOpen },
    { label: 'Faculty', to: r('faculty'), icon: UserCog }, { label: 'Students', to: r('students'), icon: GraduationCap },
    { label: 'Sessions', to: r('sessions'), icon: Clock }, { label: 'Timetable', to: r('timetable'), icon: CalendarDays },
    { label: 'Attendance', to: r('attendance'), icon: ClipboardCheck }, { label: 'Exams', to: r('exams'), icon: FileText },
    { label: 'Marks', to: r('marks'), icon: Award }, { label: 'Announcements', to: r('announcements'), icon: Megaphone },
    { label: 'Activity logs', to: r('logs'), icon: ScrollText }, { label: 'Support', to: r('tickets'), icon: LifeBuoy }, { label: 'Settings', to: '/app/profile', icon: Settings }],
  faculty: [
    { label: 'Dashboard', to: '/app', icon: LayoutDashboard }, { label: 'My subjects', to: r('subjects'), icon: BookOpen },
    { label: 'My students', to: r('students'), icon: GraduationCap }, { label: 'Notes', to: r('notes'), icon: Upload },
    { label: 'Assignments', to: r('assignments'), icon: FileText }, { label: 'Submissions', to: r('submissions'), icon: ClipboardCheck },
    { label: 'Quizzes', to: r('quizzes'), icon: ListChecks }, { label: 'Exams', to: r('exams'), icon: FileText },
    { label: 'Mark attendance', to: '/app/attendance-mark', icon: ClipboardCheck }, { label: 'Attendance records', to: r('attendance'), icon: Users },
    { label: 'Marks', to: r('marks'), icon: Award }, { label: 'Timetable', to: r('timetable'), icon: CalendarDays },
    { label: 'Announcements', to: r('announcements'), icon: Megaphone }, { label: 'AI assistant', to: '/app/ai', icon: Bot },
    { label: 'Support', to: r('tickets'), icon: LifeBuoy }, { label: 'Profile', to: '/app/profile', icon: Settings }],
  student: [
    { label: 'Dashboard', to: '/app', icon: LayoutDashboard }, { label: 'Subjects', to: r('subjects'), icon: BookOpen },
    { label: 'Notes', to: r('notes'), icon: Upload }, { label: 'Assignments', to: r('assignments'), icon: FileText },
    { label: 'My submissions', to: r('submissions'), icon: ClipboardCheck }, { label: 'Quizzes', to: '/app/quizzes', icon: ListChecks },
    { label: 'Attendance', to: r('attendance'), icon: Users }, { label: 'Marks & results', to: r('marks'), icon: Award },
    { label: 'Timetable', to: r('timetable'), icon: CalendarDays }, { label: 'Announcements', to: r('announcements'), icon: Megaphone },
    { label: 'AI assistant', to: '/app/ai', icon: Bot }, { label: 'Support', to: r('tickets'), icon: LifeBuoy }, { label: 'Profile', to: '/app/profile', icon: Settings }],
};
