import { Injectable } from '@angular/core';
import { forkJoin, Observable, ReplaySubject } from 'rxjs/index';
import { map, tap } from 'rxjs/internal/operators';
import { AttendanceData, TeacherDetail } from '../../api';
import { TeachersService } from './teachers.service';
import { findById } from '../shared/utils/filters-utils';
import { GroupsService } from '../core/services/groups.service';

@Injectable({
  providedIn: 'root'
})
export class TeacherBrowseService {

  teacher = new ReplaySubject<TeacherDetail>(1);

  constructor(private teachersService: TeachersService,
              private groupsService: GroupsService) {
  }

  loadTeacher(id: number): Observable<TeacherDetail> {
    return this.teachersService.loadTeacher(id)
      .pipe(
        tap(item => this.teacher.next(item))
      );
  }

  getTeacher(): Observable<TeacherDetail> {
    return this.teacher.asObservable();
  }


  loadAttendancesData(teacherId: number): Observable<AttendanceData[]> {
    return forkJoin(
      this.teachersService.loadAttendances(teacherId),
      this.groupsService.getList()
    ).pipe(
      map(data => {
        const [attendances, groups] = data;
        const list: AttendanceData[] = [];
        attendances.forEach(item => {
          list.push({
            ...item,
            group: groups.find(findById(item.group_id))
          });
        });
        return list;
      })
    );
  }

}
