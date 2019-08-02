import { DateDto, DateTimeDto } from './api-base';

export enum DeliveryContactType {
  LEADS = 'leads',
  STUDENTS = 'students'
}

export enum DeliveryStatus {
  PLANNED = 'planned',
  PROCESS = 'process',
  COMPLETED = 'completed',
  CANCELED = 'canceled'
}

export interface DeliveryStatusDto {
  name: string;
}

export const DeliveryContactTypeMap = new Map<DeliveryContactType, string>([
  [DeliveryContactType.LEADS, 'Лиды'],
  [DeliveryContactType.STUDENTS, 'Ученики'],
]);

export const DeliveryStatusMap = new Map<DeliveryStatus, DeliveryStatusDto>([
  [DeliveryStatus.PLANNED, {name: 'Запланирована'}],
  [DeliveryStatus.PROCESS, {name: 'В работе'}],
  [DeliveryStatus.COMPLETED, {name: 'Завершена'}],
  [DeliveryStatus.CANCELED, {name: 'Отменена'}],
]);

export interface Delivery {
  id: number;
  name: string;
  date: DateTimeDto;
  contact_type: DeliveryContactType;
  status: DeliveryStatus;
  count: number;
  active: boolean;
}

export interface DeliveryItem extends Delivery {
  statistic?: {
    planned?: number;
    error?: number;
    completed?: number;
  };
}

export interface DeliveryDetails extends Delivery {
  message: string;
  filter: string;
}
