import { Component, OnInit } from '@angular/core';
import { AttendanceStatus, DateDto, GroupData, Lesson, Student } from '../../../api';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ManagedComponent } from '../../../shared/managed-component';
import { map, mergeMap, take, takeUntil, tap } from 'rxjs/internal/operators';
import { GroupsService } from '../../groups.service';
import { GroupBrowseService } from '../group-browse.service';
import { SpinnerService } from '../../../core/spinner.service';
import { DateService } from '../../../core/date.service';
import { AttendanceService } from '../../../core/services/attendance.service';
import { NoticeService } from '../../../shared/notice.service';

interface AttendanceForm {
  date: DateDto;
}

interface StudentAttendance extends Student{
  status_id: number;
}

@Component({
  selector: 'app-attendance',
  templateUrl: './attendance.component.html',
  styleUrls: ['./attendance.component.scss']
})
export class GroupAttendanceComponent extends ManagedComponent implements OnInit {

  form: FormGroup;

  group: GroupData;

  selected: Lesson = null;

  lessons: Lesson[] = [];

  statuses: AttendanceStatus[] = [];

  attendances: StudentAttendance[];

  students: Student[];

  constructor(private fb: FormBuilder,
              private groupBrowseService: GroupBrowseService,
              private spinner: SpinnerService,
              private dateService: DateService,
              private attendanceService: AttendanceService,
              private notice: NoticeService,
              private groupsService: GroupsService) {
    super();
    this.initForm();
  }

  ngOnInit(): void {
    this.groupBrowseService
      .getGroup()
      .pipe(
        take(1),
        tap(group => this.group = group),
        mergeMap(group => this.groupsService.getListStudents(group.id)),
        tap(students => this.students = students)
      )
      .subscribe(group => {
        const date = this.dateService.getDtoNow();
        this.form.patchValue({
          date
        });
        this.loadLessons(date);
      });

    this.attendanceService
      .getStatuses()
      .subscribe(list => this.statuses = list);
  }

  initForm(): void {
    this.form = this.fb.group({
      date: null
    });

    this.form.valueChanges
      .pipe(takeUntil(this.destroyed))
      .subscribe((res: AttendanceForm) => {
        this.loadLessons(res.date);
      });
  }

  get date(): DateDto {
    return this.form.value.date;
  }

  loadLessons(date: DateDto): void {
    this.spinner.show();

    const dayWeek = this.dateService.getWeekdayFromDateDto(date);

    this.groupsService
      .getLessonsGroup(this.group.id)
      .pipe(
        take(1),
        map(list => list.filter(
          it => it.day_week === dayWeek || this.dateService.isSameDateDto(it.date, date)
        ))
      )
      .subscribe(list => {
        console.log('list', list);
        this.lessons = list.sort((a, b) => this.dateService.timeDtoCompare(a.time_start, b.time_start));
      })
      .add(() => this.spinner.hide());
  }

  loadLesson(lesson: Lesson): void {
    this.selected = lesson;
    this.spinner.show();
    this.groupsService
      .loadAttendancesByDateTime(this.group.id, this.date, lesson.time_start)
      .pipe(take(1))
      .subscribe(list => {
        this.attendances = [];
        this.students.forEach(item => {
          const status = list.find(it => it.student_id === item.id);
          this.attendances.push({
            ...item,
            status_id: status ? status.status_id : null
          });
        });
      })
      .add(() => this.spinner.hide());
  }

  updateStatus(studentId, statusId): void {
    this.groupsService.updateAttendance(
      this.group.id,
      this.date,
      this.selected.time_start,
      studentId,
      statusId
    ).subscribe(result => {
      this.notice.complete('Статус посещения ученика изменён');
    });
  }

}
