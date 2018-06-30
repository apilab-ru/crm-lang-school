import { Component, OnInit } from '@angular/core';
import { TeacherBrowseService } from '../../teacher-browse.service';
import { ManagedComponent } from '../../../shared/managed-component';
import { mergeMap, takeUntil, tap } from 'rxjs/internal/operators';
import { AttendanceData, TeacherDetail } from '../../../api';
import { Observable } from 'rxjs/index';
import { DateService } from '../../../core/date.service';
import { filterByString } from '../../../shared/utils/filters-utils';
import { Router } from '@angular/router';

interface TableEvent {
  row: AttendanceData;
  type: string;
}

@Component({
  selector: 'app-lessons',
  templateUrl: './lessons.component.html',
  styleUrls: ['./lessons.component.css']
})
export class TeacherLessonsComponent extends ManagedComponent implements OnInit {

  teacher: TeacherDetail;

  list: AttendanceData[] = [];

  loading: boolean;

  group: string;

  constructor(private browseService: TeacherBrowseService,
              private router: Router,
              private dateService: DateService) {
    super();
  }

  ngOnInit(): void {
    this.browseService
      .getTeacher()
      .pipe(
        takeUntil(this.destroyed),
        tap(teacher => this.teacher = teacher),
        mergeMap(() => this.load())
      )
      .subscribe();
  }

  get listFromFilter(): AttendanceData[] {
    return this.list
      .filter(this.filterByGroup.bind(this))
  }

  filterByGroup(lesson: AttendanceData): boolean {
    if (!this.group) {
      return true;
    }
    return filterByString(lesson.group.name, this.group);
  }

  comparatorByDate = (a, b) => {
    return this.dateService.dateDtoCompare(a, b);
  }

  comparatorByTime = (a, b) => {
    return this.dateService.timeDtoCompare(a, b);
  }

  load(): Observable<AttendanceData[]> {
    this.loading = true;
    return this.browseService
      .loadAttendancesData(this.teacher.id)
      .pipe(
        tap(() => this.loading = false),
        tap(list => this.list = list)
      );
  }

  onClick(event: TableEvent): void {
    if (event.type === 'click') {
      this.router.navigate(['/groups', event.row.group_id]);
    }
  }

}
