export interface BaseResponse {
  error?: string;
  succes: boolean;
  id?: number;
}

export interface AuthSend {
  login: string;
  password: string;
  remember?: boolean;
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

export interface User {
  id?: number;
  name: string;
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
}

export interface DateDto {
  year: number;
  month: number;
  day: number;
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
  source_id: number;
  lang_id: number;
  level_id: number;
  loyalty: number;
  category_id: number;
}

export interface StudentData extends Student {
  source: Source;
  lang?: Lang;
  level?: Level;
  category?: Category;
}

export interface Lead {
  id: number;
  student_id?: number;
  name: string;
  source_id: number;
  email: string;
  comment: string;
  // status
}

export interface Group {
  id: number;
  name: string;
  status: number;
  level_id: number;
  lang_id: number;
  teacher_id: number;
  courses_id: number;
  email: string;
  comment: string;
  date_start: DateDto;
  date_end: DateDto;
}

export interface GroupData extends Group {
  level: Level;
  lang: Lang;
  // TODO
  teacher?: Teacher;
  // TODO
  courses?: Course;
}

export interface Source {
  id: number;
  name: string;
}

export interface Lang {
  id: number;
  name: string;
}

export interface Level {
  id: number;
  name: string;
}

export interface Category {
  id: number;
  name: string;
}

export interface Lang {
  id: number;
  name: string;
}

export interface Course {
  id: number;
  name: string;
}
