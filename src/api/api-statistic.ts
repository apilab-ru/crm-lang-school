import { DateDto } from './api-base';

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
