import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { forkJoin, Observable } from 'rxjs/index';
import {
  Attendance,
  AttendanceDetail,
  BaseResponse,
  DateDto,
  Group,
  GroupData,
  Lesson,
  Student,
  TimeDto
} from '../api';
import { map } from 'rxjs/internal/operators';
import { LevelsService } from '../core/services/levels.service';
import { LangsService } from '../langs/langs.service';
import { CoursesService } from '../courses/courses.service';
import { TeachersService } from '../teachers/teachers.service';
import { take } from 'rxjs/operators';
import { GroupStatusEnum, GroupStatuses } from './group.statuses';

@Injectable({
  providedIn: 'root'
})
export class GroupsService {

  constructor(private http: CrmHttpService,
              private levelsService: LevelsService,
              private langsService: LangsService,
              private coursesService: CoursesService,
              private teachersService: TeachersService) {
  }

  getList(): Observable<Group[]> {
    return this.http.get<Group[]>('groups')
      .pipe(
        map(list => {
          return list.map(item => {
            return {
              ...item,
              statusDto: GroupStatuses.find(status => status.key === item.status)
            };
          });
        })
      );
  }

  getListData(groups: Group[]): Observable<GroupData[]> {
    return forkJoin(
      this.levelsService.getList(),
      this.langsService.getList(),
      this.coursesService.getFullList(),
      this.teachersService.getFullList()
    ).pipe(
      map(data => {
        const [levels, langs, courses, teachers] = data;
        const list: GroupData[] = [];
        groups.forEach(group => {
          list.push({
            ...group,
            level: levels ? levels.find(it => it.id === group.level_id) : null,
            lang: langs ? langs.find(it => it.id === group.lang_id) : null,
            course: courses ? courses.find(it => it.id === group.course_id) : null,
            teacher: teachers ? teachers.find(it => it.id === group.teacher_id) : null
          });
        });
        return list;
      })
    );
  }

  loadGroup(id: number): Observable<Group> {
    return this.http.get<Group>(`groups/${id}`);
  }

  loadGroupData(id: number): Observable<GroupData> {
    return forkJoin(
      this.loadGroup(id),
      this.levelsService.getList(),
      this.langsService.getList(),
      this.coursesService.getFullList(),
      this.teachersService.getFullList()
    ).pipe(
      map(data => {
        const [group, levels, langs, courses, teachers] = data;
        const groupData: GroupData = {
          ...group,
          level: levels ? levels.find(it => it.id === group.level_id) : null,
          lang: langs ? langs.find(it => it.id === group.lang_id) : null,
          course: courses ? courses.find(it => it.id === group.course_id) : null,
          teacher: teachers ? teachers.find(it => it.id === group.teacher_id) : null
        };
        return groupData;
      })
    );
  }

  add(group: Group): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('groups', group);
  }

  update(group: Group, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`groups/${id}`, group);
  }

  delete(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`groups/${id}`)
      .pipe(
        take(1)
      );
  }

  // Lessons

  updateLesson(form: Lesson, lessonId: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`lessons/${lessonId}`, form);
  }

  addLesson(form: Lesson, groupId: number): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`lessons/group/${groupId}`, form);
  }

  getLesson(id: number): Observable<Lesson> {
    return this.http.get<Lesson>(`lessons/${id}`);
  }

  getLessonsGroup(groupId: number): Observable<Lesson[]> {
    return this.http.get<Lesson[]>(`lessons/group/${groupId}`);
  }

  // Students

  getListStudents(groupId: number): Observable<Student[]> {
    return this.http.get<Student[]>(`groups/${groupId}/students`);
  }

  addStudent(groupId: number, studentId: number): Observable<Student[]> {
    return this.http.post<Student[]>(`groups/${groupId}/students/${studentId}`);
  }

  deleteStudent(groupId: number, studentId: number): Observable<Student[]> {
    return this.http.delete<Student[]>(`groups/${groupId}/students/${studentId}`);
  }

  // attendance
  loadAttendancesByDate(groupId: number, date: DateDto): Observable<Attendance[]> {
    return this.http.get<Attendance[]>(`groups/${groupId}/attendances/${date.year}/${date.month}/${date.day}`);
  }

  // attendance
  loadAttendancesByDateTime(groupId: number, date: DateDto, time: TimeDto): Observable<AttendanceDetail[]> {
    return this.http
      .get<AttendanceDetail[]>(`groups/${groupId}/attendances/${date.year}/${date.month}/${date.day}/${time.hour}/${time.minute}`);
  }

  updateAttendance(groupId: number, date: DateDto, time: TimeDto, student_id: number, status_id: number): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`groups/${groupId}/attendances`, {
      date,
      time,
      student_id,
      status_id
    });
  }

  updateStatus(groupId: number, status: GroupStatusEnum): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`groups/${groupId}/status/${status}`);
  }
}
