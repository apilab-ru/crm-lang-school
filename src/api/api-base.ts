import { User, UserRole } from './api-user';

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

export enum EntityStatus {
  active = 'active',
  archive = 'archive'
}

export interface DateTimeDto extends DateDto, TimeDto {
}

export interface Link {
  id: number;
  name: string;
  link: string;
}
