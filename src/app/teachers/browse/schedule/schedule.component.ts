import { ChangeDetectionStrategy, Component, OnInit } from '@angular/core';
import { CustomDateFormatter } from '../../../core/date-formatter.provider';
import { CalendarDateFormatter, CalendarEvent as CalendarEventBase, DAYS_OF_WEEK } from 'angular-calendar';
import { ManagedComponent } from '../../../shared/managed-component';
import { CalendarMode, colors, LessonData, TeacherDetail, TimeDto } from '../../../../api';
import { Subject } from 'rxjs/index';
import { SpinnerService } from '../../../core/spinner.service';
import { DateService } from '../../../core/date.service';
import { TeacherBrowseService } from '../../teacher-browse.service';
import { TeachersService } from '../../teachers.service';
import { Router } from '@angular/router';
import { takeUntil } from 'rxjs/internal/operators';
import { startOfWeek } from 'date-fns';

interface CalendarEvent extends CalendarEventBase {
  lesson: LessonData;
}

interface CalendarClick {
  event: CalendarEvent;
}

@Component({
  selector: 'app-schedule',
  templateUrl: './schedule.component.html',
  styleUrls: ['./schedule.component.css'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: CalendarDateFormatter,
      useClass: CustomDateFormatter
    }
  ]
})
export class TeacherScheduleComponent extends ManagedComponent implements OnInit {

  view: CalendarMode = CalendarMode.week;

  viewDate: Date = new Date();

  events: CalendarEvent[] = [];

  lessons: LessonData[] = [];

  refresh: Subject<any> = new Subject();

  locale = 'ru';

  weekStartsOn: number = DAYS_OF_WEEK.MONDAY;

  weekendDays: number[] = [DAYS_OF_WEEK.SATURDAY, DAYS_OF_WEEK.SUNDAY];

  teacher: TeacherDetail;

  activeDayIsOpen = false;

  constructor(private dateService: DateService,
              private spinner: SpinnerService,
              private router: Router,
              private teacherService: TeachersService,
              private teacherBrowseService: TeacherBrowseService) {
    super();
  }

  get isModeMonth(): boolean {
    return this.view === CalendarMode.month;
  }

  get isModeWeek(): boolean {
    return this.view === CalendarMode.week;
  }

  get isModeDay(): boolean {
    return this.view === CalendarMode.day;
  }

  ngOnInit(): void {
    this.teacherBrowseService
      .getTeacher()
      .pipe(takeUntil(this.destroyed))
      .subscribe(teacher => {
        this.teacher = teacher;
        this.load();
      });
  }

  setModeMonth(): void {
    this.view = CalendarMode.month;
  }

  setModeWeek(): void {
    this.view = CalendarMode.week;
  }

  setModeDay(): void {
    this.view = CalendarMode.day;
  }

  onViewDateChange(): void {
    this.gen();
  }

  gen(): void {
    this.events = [];
    this.lessons.forEach(it => {
      this.events.push(... this.genEventsFromSchedule(it));
    });
    this.refresh.next();
  }

  genEventsFromSchedule(lesson: LessonData): CalendarEvent[] {

    const list: CalendarEvent[] = [];

    if (!lesson.is_regular) {

      const dateDto = lesson.date;
      list.push({
        title:
          `${lesson.group.name} 
           ${this.getStringTime(lesson.time_start)}-${this.getStringTime(lesson.time_end)}`,
        color: colors.blue,
        start: this.dateService.getDateFromDto(dateDto, lesson.time_start),
        end: this.dateService.getDateFromDto(dateDto, lesson.time_end),
        lesson: lesson
      });

    } else {

      for (let week = 0; week < 6; week++) {

        const date = startOfWeek(this.viewDate, {
          weekStartsOn: 1
        });

        date.setDate(date.getDay() + week * 7);

        const dateDto = this.dateService.getDtoFromWeek(lesson.day_week, date);

        list.push({
          title:
            `${lesson.group.name} 
             ${this.getStringTime(lesson.time_start)}-${this.getStringTime(lesson.time_end)}`,
          color: colors.blue,
          start: this.dateService.getDateFromDto(dateDto, lesson.time_start),
          end: this.dateService.getDateFromDto(dateDto, lesson.time_end),
          lesson: lesson
        });

      }
    }

    return list;
  }

  getStringTime(time: TimeDto): string {
    return this.dateService.timeToString(time);
  }

  eventClicked(event: CalendarClick): void {
    this.router.navigate(['/groups', event.event.lesson.group_id]);
  }

  load(): void {
    this.spinner.show();
    this.teacherService
      .loadLessons(this.teacher.id)
      .subscribe(lessons => {
        this.lessons = lessons;
        this.gen();
        this.spinner.hide();
      }, () => {
        this.spinner.hide();
      });
  }

}
