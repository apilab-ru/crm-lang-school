export interface Statistic {
  leads: number;
  leadsWeek: number;
  students: number;
  groups: number;
}

export interface ResponseLeadStatistic {
  total: StatisticTotal;
  table: StatisticChangeStatus[];
  chart: StatisticLeadChart[];
}

export interface StatisticTotal {
  [key: number]: number;
}

export interface StatisticLeadChart {
  label: string | number;
  data: number[];
  meta: {date: string, label: string}[];
}

export interface StatisticChangeStatus {
  from: number;
  fromCount: number;
  to: number;
  toCount: number;
}

export enum StatisticMode {
  day = 'day',
  week = 'week',
  month = 'month',
  year = 'year'
}

export const StatisticModeMap = new Map<StatisticMode, string>([
  [StatisticMode.day, 'По дням'],
  [StatisticMode.week, 'По неделям'],
  [StatisticMode.month, 'По месяцам'],
  [StatisticMode.year, 'По годам']
]);

export interface LeadFilter {
  from: string;
  to: string;
  status_list: number[];
  source_list: number[];
  mode: string;
}
