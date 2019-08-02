import { Component, OnInit } from '@angular/core';
import { TeacherBrowseService } from '../../teacher-browse.service';
import { ManagedComponent } from '../../../shared/managed-component';
import { debounceTime, mergeMap, takeUntil, tap } from 'rxjs/internal/operators';
import { AttendanceData, Group, TeacherDetail } from '../../../../api';
import { Observable } from 'rxjs';
import { DateService } from '../../../core/date.service';
import { filterByString } from '../../../shared/utils/filters-utils';
import { Router } from '@angular/router';
import { SortFunction } from '../../../shared/grid/utils';
import { compareString } from '../../../shared/sort.utils';
import { FormControl } from '@angular/forms';

@Component({
  selector: 'app-lessons',
  templateUrl: './lessons.component.html',
  styleUrls: ['./lessons.component.css']
})
export class TeacherLessonsComponent extends ManagedComponent implements OnInit {

  teacher: TeacherDetail;

  list: AttendanceData[] = [];
  listFromFilter: AttendanceData[] = [];

  loading: boolean;

  group: string;
  groupNameControl = new FormControl();

  private readonly debounceTime = 100;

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

    this.groupNameControl
      .valueChanges
      .pipe(
        takeUntil(this.destroyed),
        debounceTime(this.debounceTime)
      )
      .subscribe(() => {
        this.listFromFilter = this.getListFromFilter();
      });
  }

  getListFromFilter(): AttendanceData[] {
    return this.list
      .filter(this.filterByGroup.bind(this));
  }

  get compareByTime(): SortFunction {
    return (a, b) => {
      return this.dateService.timeDtoCompare(a, b);
    };
  }

  get compareByDate(): SortFunction {
    return (a, b) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get compareByGroup(): SortFunction {
    return (a: Group, b: Group) => {
      return compareString(a.name, b.name);
    };
  }

  filterByGroup(lesson: AttendanceData): boolean {
    if (!this.group) {
      return true;
    }
    return filterByString(lesson.group.name, this.group);
  }

  load(): Observable<AttendanceData[]> {
    this.loading = true;
    return this.browseService
      .loadAttendancesData(this.teacher.id)
      .pipe(
        tap(() => this.loading = false),
        tap(list => {
          this.list = list;
          this.listFromFilter = this.getListFromFilter();
        })
      );
  }

  onClick(item: AttendanceData): void {
    this.router.navigate(['/groups', item.group_id]);
  }

}
