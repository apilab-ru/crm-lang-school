import { DateDto } from './index';

export interface ChartLine {
  data: number[];
  label: string;
}

export interface DataStatusRow {
  new: number;
  work: number;
  cancel: number;
  complete: number;
}

export interface LineData extends DataStatusRow {
  date: string;
  dateDto: DateDto;
}

export const ColorSchema = {
  new: {
    primary: '#0288D1',
    secondary: '#B3E5FC',
    opacity: 'rgba(2, 136, 209, 0.2)',
    background: '#fff',
    border: '#01579B'
  },
  work: {
    primary: '#2E7D32',
    secondary: '#A5D6A7',
    opacity: 'rgba(46, 125, 50, 0.2)',
    background: '#fff',
    border: '#1B5E20'
  },
  cancel: {
    primary: '#EF5350',
    secondary: '#FFCDD2',
    opacity: 'rgba(239, 83, 80, 0.2)',
    background: '#fff',
    border: '#B71C1C'
  },
  complete: {
    primary: '#FFFF00',
    secondary: '#FFF59D',
    opacity: 'rgba(255, 255, 0, 0.2)',
    background: '#fff',
    border: '#FFD600'
  }
};
