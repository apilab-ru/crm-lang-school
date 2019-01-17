import { DateDto } from './api-base';

export interface StatisticLeadTotal {
  new?: number;
  work?: number;
  cancel?: number;
  complete?: number;
  total: number;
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

export interface ResponseLeadStatistic {
  list: LeadStatistic;
  totalStatistic: StatisticLeadTotal;
}
