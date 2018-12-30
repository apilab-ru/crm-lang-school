import { User } from './api-user';
import { DateDto, Link, Sex } from './api-base';
import { Source } from './api-lead';
import { Lang } from './api-lang';
import { Level } from './api-level';

export enum StudentType {
  simple = 'simple',
  corporate = 'corporate'
}

export interface StudentTypeDto {
  name: string;
  key: StudentType;
}

export const STUDENT_TYPE_LIST: StudentTypeDto[] = [
  {
    name: 'Обычный',
    key: StudentType.simple
  },
  {
    name: 'Корпоративный',
    key: StudentType.corporate
  }
];

export interface Student extends User {
  type: StudentType;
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
  corporate_manager: number;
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

export interface Category {
  id: number;
  name: string;
  age: number;
}

export interface StudentManualsResponse {
  links: Link[];
  linksStudent: Link[];
}

export const LOYALTY_COLORS = {
  0: '#E57373',
  1: '#F06292',
  2: '#BA68C8',
  3: '#9575CD',
  4: '#7986CB',
  5: '#FF9800',
  6: '#F0F4C3',
  7: '#DCE775',
  8: '#64FFDA',
  9: '#AED581',
  10: '#2E7D32'
};
