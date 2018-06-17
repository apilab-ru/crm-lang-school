import { Injectable } from '@angular/core';
import { Observable, ReplaySubject } from 'rxjs/index';
import { mergeMap, tap } from 'rxjs/internal/operators';
import { GroupData, StudentData } from '../../api';
import { StudentService } from '../student.service';
import { GroupsService } from '../../groups/groups.service';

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

  loadGroups(): Observable<GroupData[]> {
    return this.getStudent()
      .pipe(
        mergeMap(student => this.studentService.loadGroups(student.id)),
        mergeMap(groups => this.groupService.getListData(groups))
      );
  }
}
