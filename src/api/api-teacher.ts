import { User } from './api-user';
import { DateDto, Sex } from './api-base';

export interface Teacher extends User {
  info: string;
  birthday: DateDto;
  phone: string;
  employment_date: DateDto;
  sex: Sex;
  rate: number;
}

export interface TeacherDetail extends Teacher {
  courses: number[];
  langs: number[];
  categories: number[];
}
