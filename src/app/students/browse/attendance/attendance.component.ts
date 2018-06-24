import { Component, OnInit } from '@angular/core';
import { AttendanceStatus, AttendanceStudent, AttendanceStudentData, StudentData } from '../../../api';
import { StudentBrowseService } from '../student-browse.service';
import { mergeMap, take, tap } from 'rxjs/internal/operators';
import { Observable } from 'rxjs/index';
import { StudentService } from '../../student.service';
import { filterByString } from '../../../shared/utils/filters-utils';
import { AttendanceService } from '../../../core/services/attendance.service';

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.css']
})
export class StudentAttendanceComponent implements OnInit {

  name: string;

  loading = false;

  list: AttendanceStudentData[] = [];

  student: StudentData;

  statuses: AttendanceStatus[];

  constructor(private studentBrowseService: StudentBrowseService,
              private attendanceService: AttendanceService,
              private studentService: StudentService) {
  }

  get listFromFilter() {
    return this.list
      .filter(this.findByName.bind(this));
  }

  ngOnInit(): void {
    this.studentBrowseService
      .getStudent()
      .pipe(
        tap(student => this.student = student),
        mergeMap(student => this.loadList(student.id))
      )
      .subscribe();

    this.attendanceService
      .getStatuses()
      .pipe(take(1))
      .subscribe(list => this.statuses = list);
  }

  reload(): void {
    this.loadList(this.student.id).subscribe();
  }

  loadList(studentId: number): Observable<AttendanceStudent[]> {
    this.loading = true;
    return this.studentService.getAttendancesData(studentId)
      .pipe(
        tap(list => this.list = list),
        tap(() => this.loading = false, () => this.loading = false)
      );
  }

  findByName(item: AttendanceStudentData): boolean {
    return filterByString(item.group.name, this.name);
  }

  getStatusName(status: number): string {
    return (this.statuses) ? this.statuses.find(it => it.id === status).name : null;
  }

}
