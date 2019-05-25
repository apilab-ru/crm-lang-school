import { Injectable } from '@angular/core';
import {
  Attendance,
  AttendanceData,
  BaseResponse,
  GroupDetail,
  GroupDetailData,
  Lesson,
  LessonData,
  Teacher,
  TeacherDetail
} from '../../api';
import { forkJoin, Observable, of } from 'rxjs/index';
import { map, take, tap } from 'rxjs/internal/operators';
import { CrmHttpService } from '../core/crm-http.service';
import { LangsService } from '../core/services/langs.service';
import { CoursesService } from '../core/services/courses.service';
import { LevelsService } from '../core/services/levels.service';
import { findById } from '../shared/utils/filters-utils';
import { GroupsService } from '../core/services/groups.service';

@Injectable({
  providedIn: 'root'
})
export class TeachersService {

  list: Teacher[] = null;

  constructor(private http: CrmHttpService,
              private langsService: LangsService,
              private coursesService: CoursesService,
              private levelsService: LevelsService) {
  }

  getFullList(): Observable<Teacher[]> {
    if (this.list) {
      return of(this.list);
    } else {
      return this.getList();
    }
  }

  getList(): Observable<Teacher[]> {
    return this.http.get<Teacher[]>('teachers')
      .pipe(
        tap(list => this.list = list)
      );
  }

  loadTeacher(id: number): Observable<TeacherDetail> {
    return this.http.get<TeacherDetail>(`teachers/${id}`)
      .pipe(take(1));
  }

  updateTeacher(form: TeacherDetail, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`teachers/${id}`, form);
  }

  addTeacher(form: TeacherDetail): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`teachers`, form);
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`teachers/${id}`);
  }

  getGroups(teacherId: number): Observable<GroupDetail[]> {
    return this.http.get<GroupDetail[]>(`teachers/${teacherId}/groups`);
  }

  getGroupsDetail(teacherId: number): Observable<GroupDetailData[]> {
    return forkJoin(
      this.getGroups(teacherId),
      this.langsService.getFullList(),
      this.coursesService.getFullList(),
      this.levelsService.getList()
    ).pipe(
      map(data => {
        const list: GroupDetailData[] = [];

        const [groups, langs, courses, levels] = data;
        groups.forEach(group => {
          list.push({
            ...group,
            lang: langs.find(findById(group.lang_id)),
            level: levels.find(findById(group.level_id)),
            course: courses.find(findById(group.course_id))
          });
        });
        return list;
      })
    );
  }

  loadLessons(teacherId: number): Observable<LessonData[]> {
    return forkJoin(
      this.http.get<Lesson[]>(`lessons/teacher/${teacherId}`),
      this.getGroups(teacherId)
    ).pipe(
      map(data => {
        const list: LessonData[] = [];
        const [lessons, groups] = data;
        lessons.forEach(lesson => {
          list.push({
            ...lesson,
            group: groups.find(gr => gr.id === lesson.group_id)
          });
        });
        return list;
      })
    );
  }

  loadAttendances(teacherId: number): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`teachers/${teacherId}/attendances`);
  }
}
