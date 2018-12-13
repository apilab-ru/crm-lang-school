import { GroupStatusDto, GroupStatusEnum } from './groups/group.statuses';

export interface BaseResponse {
  error?: string;
  success?: boolean;
  id?: number;
}

export interface AuthSend {
  login: string;
  password: string;
  remember?: boolean;
  type: UserRole;
}

export interface AuthResponse extends BaseResponse {
  user: User;
}

export enum UserRole {
  manager = 'manager',
  admin = 'admin',
  teacher = 'teacher',
  student = 'student'
}

export interface Entity {
  name: string;
}

export interface User extends Entity {
  id: number;
  email: string;
  photo?: string;
  role: UserRole;
  cookie?: string;
}

export interface Teacher extends User {
  info: string;
  birthday: DateDto;
  phone: string;
  employment_date: DateDto;
  sex: Sex;
  rate: number;
}

export interface DateDto {
  year: number;
  month: number;
  day: number;
}

export interface TimeDto {
  hour: number;
  minute: number;
}

export enum Sex {
  male = 'male',
  female = 'female'
}

export interface Student extends User {
  phone: string;
  sex: Sex;
  birthday: DateDto;
  address: string;
  sources: number[];
  lang_id: number;
  level_id: number;
  loyalty: number;
  category_id: number;
  parent_name: string;
  parent_phone: string;
  school: string;
  passport: string;
  contract_number: string;
}

export interface StudentForm extends Student {
  groups?: number[];
}

export interface StudentData extends Student {
  source: Source[];
  lang?: Lang;
  level?: Level;
  category?: Category;
}

export enum LeadStatus {
  new = 'new',
  work = 'work',
  cancel = 'cancel',
  complete = 'complete'
}

export interface Lead {
  id: number;
  name: string;
  date_create: DateDto;
  date_change: DateDto;
  student_id?: number;
  sources: number[];
  email: string;
  comment: string;
  status: LeadStatus;
  phone: string;
}

export interface LeadData extends Lead {
  source: Source[];
  student?: Student;
}

export enum EntityStatus {
  active = 'active',
  archive = 'archive'
}

export interface Group {
  id: number;
  name: string;
  status: GroupStatusEnum;
  statusDto: GroupStatusDto;
  level_id: number;
  lang_id: number;
  teacher_id: number;
  course_id: number;
  email: string;
  comment: string;
  date_start: DateDto;
  date_end: DateDto;
  cost: number;
  note: string;
  type_visit: string;
  address: string;
}

export interface GroupData extends Group {
  level: Level;
  lang: Lang;
  teacher?: Teacher;
  course?: Course;
  attendee_count?: number;
}

export interface GroupStudent extends GroupData {
  loyalty: TeacherLoyalty;
  attendee_count?: number;
}

export interface Source {
  id: number;
  name: string;
}

export interface Lang {
  id: number;
  name: string;
  name_dative: string;
  color: string;
}

export interface Level {
  id: number;
  name: string;
}

export interface Category {
  id: number;
  name: string;
  age: number;
}

export interface Lang {
  id: number;
  name: string;
}

export interface Course {
  id: number;
  name: string;
  lang_id: number;
  lessons: number;
  description: string;
  total_price: number;
}

export interface CourseData extends Course {
  lang: Lang;
}

export interface Lesson {
  id?: number;
  group_id?: number;
  is_regular: boolean;
  day_week: number;
  time_start: TimeDto;
  time_end: TimeDto;
  date?: DateDto;
}

export interface LessonData extends Lesson {
  group: Group;
}

export enum TransactionType {
  DEPOSIT = 'deposit',
  PAYMENT = 'payment',
  WITHDRAWAL = 'withdrawal'
}

export interface DateTimeDto extends DateDto, TimeDto {
}

export interface Transaction {
  id: number;
  type: TransactionType;
  entity_id: number;
  value: number;
  date_create: DateTimeDto;
  description: string;
}

export interface BalanceResponse {
  balance: number;
}

export interface AttendanceStatus {
  id: number;
  name: string;
  charge: boolean;
}

export interface AttendanceDetail {
  id: number;
  status_id: number;
  student_id: number;
}

export interface AttendanceDetailData extends AttendanceDetail {
  status?: AttendanceStatus;
}

export interface Attendance {
  id: number;
  group_id: number;
  date: DateDto;
  time: TimeDto;
  students?: AttendanceDetailData[];
}

export interface AttendanceData extends Attendance {
  group: Group;
}

export interface AttendanceStudent extends Attendance {
  status_id: number;
  cost: number;
}

export interface AttendanceStudentData extends AttendanceStudent {
  group: Group;
}

export interface TeacherDetail extends Teacher {
  courses: number[];
  langs: number[];
  categories: number[];
}

export interface GroupDetail extends Group {
  student_count: number;
}

export interface GroupDetailData extends GroupDetail {
  lang: Lang;
  level: Level;
  course?: Course;
  students_count?: number;
}

export interface TeacherLoyalty {
  teacher_id: number;
  loyalty: number;
}

export interface Statistic {
  leads: number;
  leadsWeek: number;
  students: number;
  groups: number;
}

export interface LeadStatistic {
  keys: DateDto[];
  complete: number[];
  work: number[];
  new: number[];
  cancel: number[];
}

// CALENDAR
export enum CalendarMode {
  month = 'month',
  week = 'week',
  day = 'day'
}

export const colors: any = {
  blue: {
    primary: '#1e90ff',
    secondary: '#D1E8FF'
  }
};

export interface StudentCourse {
  student_id: number;
  course_id: number;
}

export interface StudentCourseData extends StudentCourse {
  course: CourseData;
}

export interface Link {
  id: number;
  name: string;
  link: string;
}

export interface StudentManualsResponse {
  links: Link[];
  linksStudent: Link[];
}

export const GROUP_TYPE_VISIT = [
  {
    key: 'daytime',
    name: 'Дневная'
  },
  {
    key: 'evening',
    name: 'Вечерняя'
  }
];
