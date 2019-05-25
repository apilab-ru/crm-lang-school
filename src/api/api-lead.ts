import { DateDto } from './api-base';
import { Student } from './api-students';

/*export enum LeadStatus {
  new = 'new',
  work = 'work',
  cancel = 'cancel',
  complete = 'complete'
}*/

export interface LeadStatusDto {
  name: string;
  key: string;
  id: number;
  parent: number;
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
  status: number;
  phone: string;
}

export interface Source {
  id: number;
  name: string;
}

export interface LeadData extends Lead {
  source: Source[];
  student?: Student;
}
