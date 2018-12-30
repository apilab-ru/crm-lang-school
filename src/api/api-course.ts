import { Lang } from './api-lang';

export interface Course {
  id: number;
  name: string;
  lang_id: number;
  lessons: number;
  description: string;
  total_price: number;
}

export interface CourseData extends Course {
  lang: Lang;
}

export interface StudentCourse {
  student_id: number;
  course_id: number;
}

export interface StudentCourseData extends StudentCourse {
  course: CourseData;
}
