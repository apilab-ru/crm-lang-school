import { Component, OnInit, ViewChild } from '@angular/core';
import {
  AttendanceForm,
  AttendanceStatus,
  DateDto,
  GroupData,
  Lesson,
  LessonAttendanceResponse,
  Student,
  StudentAttendance
} from '../../../../api';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { ManagedComponent } from '../../../shared/managed-component';
import { debounceTime, filter, map, mergeMap, take, takeUntil, tap } from 'rxjs/internal/operators';
import { GroupsService } from '../../../core/services/groups.service';
import { GroupBrowseService } from '../group-browse.service';
import { SpinnerService } from '../../../core/spinner.service';
import { DateService } from '../../../core/date.service';
import { AttendanceService } from '../../../core/services/attendance.service';
import { NoticeService } from '../../../shared/notice.service';
import * as moment from 'moment';
import { CheckDateFunction } from '../../../shared/forms/datepicker/datepicker.component';
import { LayoutService } from '../../../core/services/layout.service';
import { ModalComponent } from '../../../shared/modal/modal.component';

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

  homeWorkControl = new FormControl();

  private lessonAttendance: LessonAttendanceResponse;

  private students: Student[];

  private readonly debounceTime = 1500;

  private schedule = {
    week: new Map<number, boolean>(),
    dates: new Map<string, boolean>()
  };

  @ViewChild('studentsModal') private studentsModal: ModalComponent;

  constructor(
    private fb: FormBuilder,
    private groupBrowseService: GroupBrowseService,
    private spinner: SpinnerService,
    private dateService: DateService,
    private attendanceService: AttendanceService,
    private notice: NoticeService,
    private groupsService: GroupsService,
    private layoutService: LayoutService,
  ) {
    super();
    this.initForm();
  }

  get date(): DateDto {
    return this.form.value.date;
  }

  get isMobile(): boolean {
    return this.layoutService.isMobile;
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

    this.groupBrowseService
      .getGroup()
      .pipe(
        take(1),
        mergeMap(group => this.groupsService.getLessonsGroup(group.id))
      ).subscribe(schedule => {
        this.genSchedule(schedule);
      });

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

    this.homeWorkControl
      .valueChanges
      .pipe(
        debounceTime(this.debounceTime),
        takeUntil(this.destroyed),
        filter(homeWork => homeWork !== this.lessonAttendance.home_work)
      ).subscribe(homeWork => {
      this.lessonAttendance.home_work = homeWork;
      this.updateLessonAttendee();
    });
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
        this.lessons = list.sort((a, b) => this.dateService.timeDtoCompare(a.time_start, b.time_start));
      })
      .add(() => this.spinner.hide());
  }

  loadLesson(lesson: Lesson): void {
    this.openLesson(lesson);
    this.spinner.show();
    this.groupsService
      .loadAttendanceByDateTime(this.group.id, this.date, lesson.time_start)
      .pipe(take(1))
      .subscribe(lessonAttendee => {
        this.attendances = [];
        this.lessonAttendance = lessonAttendee;
        this.homeWorkControl.patchValue(lessonAttendee.home_work);
        this.students.forEach(item => {
          let attendee = lessonAttendee.list.find(it => it.student_id === item.id);
          if (!attendee) {
            attendee = {
              id: null,
              status_id: null,
              student_id: item.id,
              comment: null,
              rating: null,
              homework_status: null
            };
          }
          this.attendances.push({
            student: item,
            attendee: attendee,
            dateTime: {
              ...this.date,
              ...lesson.time_start
            }
          });
        });
      })
      .add(() => this.spinner.hide());
  }

  openLesson(lesson: Lesson): void {
    this.selected = lesson;
    if (this.isMobile) {
      this.studentsModal.open();
    }
  }

  close(): void {
    this.selected = null;
    if (this.isMobile) {
      this.studentsModal.close();
    }
  }

  updateLessonAttendee(): void {
    const attendee = {
      id: this.lessonAttendance.id,
      group_id: this.group.id,
      home_work: this.lessonAttendance.home_work,
      date: this.date,
      time: this.selected.time_start
    };
    this.groupsService
      .updateLessonAttendance(attendee)
      .subscribe(() => {
        this.notice.complete('Домашнее задание сохранено');
      });
  }

  get checkDate(): CheckDateFunction {
    return (date: moment.Moment) => {
      return this.schedule.week.get(date.day())
        || this.schedule.dates.get(this.dateService.getStringFromMoment(date));
    };
  }

  private genSchedule(lessons: Lesson[]): void {
    lessons.forEach(lesson => {
      if (lesson.is_regular) {
        this.schedule.week.set(lesson.day_week, true);
      } else {
        this.schedule.dates.set(
          this.dateService.getStringFromDto(lesson.date), true
        );
      }
    });
  }

}
