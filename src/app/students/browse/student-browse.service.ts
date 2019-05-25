import { Injectable } from '@angular/core';
import { forkJoin, Observable, ReplaySubject } from 'rxjs/index';
import { map, mergeMap, take, tap } from 'rxjs/internal/operators';
import { GroupStudent, StudentData, StudentManualsResponse } from '../../../api';
import { StudentService } from '../../core/services/student.service';
import { GroupsService } from '../../core/services/groups.service';

@Injectable({
  providedIn: 'root'
})
export class StudentBrowseService {

  student = new ReplaySubject<StudentData>(1);

  constructor(private studentService: StudentService,
              private groupService: GroupsService) {
  }

  loadStudent(id: number): Observable<StudentData> {
    return this.studentService.loadStudentData(id)
      .pipe(
        tap(item => this.student.next(item))
      );
  }

  getStudent(): Observable<StudentData> {
    return this.student.asObservable();
  }

  loadGroups(studentId: number): Observable<GroupStudent[]> {
    return this.studentService.loadGroups(studentId)
      .pipe(
        mergeMap(groups => forkJoin(
          this.groupService.getListData(groups),
          this.studentService.loadTeachersLoyalty(studentId)
        )),
        map(data => {
          const list: GroupStudent[] = [];
          const [groups, scores] = data;
          groups.forEach(group => {
            list.push({
              ...group,
              loyalty: scores.find(it => it.teacher_id === group.teacher_id)
            });
          });
          return list;
        })
      );
  }

  getManuals(): Observable<StudentManualsResponse> {
    return this.getStudent()
      .pipe(
        take(1),
        mergeMap(student => this.studentService.loadManuals(student.id))
      );
  }
}
