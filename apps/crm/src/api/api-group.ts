import { GroupStatusDto, GroupStatusEnum } from '../app/groups/group.statuses';
import { DateDto } from './api-base';
import { Teacher } from './api-teacher';
import { Lang } from './api-lang';
import { Course } from './api-course';
import { Level } from './api-level';
import { Student } from './api-students';

export interface Group {
  id: number;
  name: string;
  status: GroupStatusEnum;
  statusDto: GroupStatusDto;
  level_id: number;
  lang_id: number;
  teacher_id: number;
  course_id: number;
  email: string;
  comment: string;
  date_start: DateDto;
  date_end: DateDto;
  cost: number;
  note: string;
  type_visit: string;
  address: string;
}

export interface GroupDetail extends Group {
  student_count: number;
}

export interface GroupDetailData extends GroupDetail {
  lang: Lang;
  level: Level;
  course?: Course;
  students_count?: number;
}

export interface TeacherLoyalty {
  teacher_id: number;
  loyalty: number;
}

export interface GroupStudent extends GroupData {
  loyalty: TeacherLoyalty;
  attendee_count?: number;
}

export interface GroupData extends Group {
  level: Level;
  lang: Lang;
  teacher?: Teacher;
  course?: Course;
  attendee_count?: number;
}

export const GROUP_TYPE_VISIT = [
  {
    key: 'daytime',
    name: 'Дневная'
  },
  {
    key: 'evening',
    name: 'Вечерняя'
  }
];

export interface GroupStudentStatistic {
  student_id: number;
  rating: number;
  visited_lesson: number;
  total_lesson: number;
}

export interface GroupStudentDataStatistic extends GroupStudentStatistic {
  student: Student;
}
