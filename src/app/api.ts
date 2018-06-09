export interface BaseResponse {
  error?: string;
  succes: boolean;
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
  id: number;
  name: string;
  email: string;
  photo?: string;
  role: UserRole;
  cookie?: string;
}

export interface Teacher extends User {
  info: string;
  birthday: DateDto;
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
