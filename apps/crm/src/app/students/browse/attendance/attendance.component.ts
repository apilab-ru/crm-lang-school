import { Component, OnInit } from '@angular/core';
import {
  AttendanceStatus,
  AttendanceStudent,
  AttendanceStudentData,
  DateDto,
  HOMEWORK_STATUS_LIST,
  HomeworkStatusDto,
  StudentData,
  StudentType,
  TimeDto
} from '../../../../api';
import { StudentBrowseService } from '../student-browse.service';
import { mergeMap, take, tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { StudentService } from '../../student.service';
import { filterByString } from '../../../shared/utils/filters-utils';
import { AttendanceService } from '../../../core/services/attendance.service';
import { SortFunction } from '../../../shared/grid/utils';
import { DateService } from '../../../core/date.service';

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.scss']
})
export class StudentAttendanceComponent implements OnInit {

  name: string;

  loading = false;

  list: AttendanceStudentData[] = [];

  student: StudentData;

  statuses: AttendanceStatus[];

  private readonly homeWorkStatusList = HOMEWORK_STATUS_LIST;

  constructor(private studentBrowseService: StudentBrowseService,
              private attendanceService: AttendanceService,
              private dateService: DateService,
              private studentService: StudentService) {
  }

  get listFromFilter() {
    return this.list
      .filter(this.findByName.bind(this));
  }

  get dateSort(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get timeSort(): SortFunction {
    return (a: TimeDto, b: TimeDto) => {
      return this.dateService.timeDtoCompare(a, b);
    };
  }

  get isSimple(): boolean {
    return this.student && this.student.type === StudentType.simple;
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

  getStatusName(statusId: number): string {
    if (!statusId) {
      return 'Не посещал';
    }
    const status = this.statuses && this.statuses.find(it => it.id === statusId);
    return status ? status.name : null;
  }

  getHomeWorkStatus(item: AttendanceStudentData): HomeworkStatusDto {
    return !item.homework_status ? null
      : this.homeWorkStatusList.find(st => st.key === item.homework_status);
  }

}
