import { DateDto, DateTimeDto, TimeDto } from './api-base';
import { Group } from './api-group';
import { Student } from './api-students';

export interface AttendanceStatus {
  id: number;
  name: string;
  charge: boolean;
}

export interface AttendanceDetail {
  id: number;
  status_id: number;
  student_id: number;
  comment: string;
  rating: number;
  homework_status: HomeworkStatus;
}

export interface AttendanceDetailData extends AttendanceDetail {
  status?: AttendanceStatus;
}

export interface LessonAttendance {
  id: number;
  group_id: number;
  date: DateDto;
  time: TimeDto;
  home_work: string;
}

export interface Attendance extends LessonAttendance {
  students?: AttendanceDetailData[];
}

export interface AttendanceData extends Attendance {
  group: Group;
}

export enum HomeworkStatus {
  complete = 'complete',
  part = 'part',
  not_ready = 'not_ready'
}

export interface HomeworkStatusDto {
  name: string;
  key: HomeworkStatus;
}

export const HOMEWORK_STATUS_LIST: HomeworkStatusDto[] = [
  {
    name: 'Готово',
    key: HomeworkStatus.complete
  },
  {
    name: 'Частично',
    key: HomeworkStatus.part
  },
  {
    name: 'Не готово',
    key: HomeworkStatus.not_ready
  },
];

export interface AttendanceStudent extends Attendance {
  status_id: number;
  cost: number;
  rating: number;
  comment: string;
  homework_status: HomeworkStatus;
}

export interface AttendanceStudentData extends AttendanceStudent {
  group: Group;
}

export interface AttendanceForm {
  date: DateDto;
}

export interface StudentAttendance {
  dateTime: DateTimeDto;
  student: Student;
  attendee: AttendanceDetail;
}

export interface LessonAttendanceResponse {
  id: number;
  home_work: string;
  list: AttendanceDetail[];
}
