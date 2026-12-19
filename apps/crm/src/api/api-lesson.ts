import { DateDto, TimeDto } from './api-base';
import { Group } from './api-group';

export interface Lesson {
  id?: number;
  group_id?: number;
  is_regular: boolean;
  day_week: number;
  time_start: TimeDto;
  time_end: TimeDto;
  date?: DateDto;
}

export interface LessonData extends Lesson {
  group: Group;
}
