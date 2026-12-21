import { UserClient, UserRole } from './api-user';

export interface BaseResponse {
  error?: string;
  success?: boolean;
  id?: number;
}

/** Body of `POST auth/demo`: opens the demo account of the role, no password needed. */
export interface AuthSend {
  role: UserRole;
}

/** Response of `POST auth/demo`. The token is sent back as `Authorization: Bearer <token>`. */
export interface AuthResponse {
  token: string;
  user: UserClient;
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
