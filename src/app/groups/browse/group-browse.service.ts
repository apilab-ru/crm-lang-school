import { Injectable } from '@angular/core';
import { GroupData, GroupStudentDataStatistic } from '../../../api';
import { Observable, ReplaySubject } from 'rxjs/index';
import { GroupsService } from '../../core/services/groups.service';
import { map, tap } from 'rxjs/internal/operators';
import { forkJoin } from 'rxjs';
import { StudentService } from '../../core/services/student.service';

@Injectable({
  providedIn: 'root'
})
export class GroupBrowseService {

  group = new ReplaySubject<GroupData>(1);

  constructor(
    private groupsService: GroupsService,
    private studentService: StudentService,
  ) {
  }

  loadGroup(id: number): Observable<GroupData> {
    return this.groupsService.loadGroupData(id)
      .pipe(
        tap(group => this.group.next(group))
      );
  }

  getGroup(): Observable<GroupData> {
    return this.group.asObservable();
  }

  getStudentsDataStatistics(groupId: number): Observable<GroupStudentDataStatistic[]> {
    return forkJoin(
      this.studentService.getFullList(),
      this.groupsService.getStudentsStatistic(groupId)
    ).pipe(
      map(data => {
        const [students, list] = data;
        return list.map(item => {
          return {
            ...item,
            student: students.find(st => st.id === item.student_id)
          };
        });
      })
    );
  }
}
