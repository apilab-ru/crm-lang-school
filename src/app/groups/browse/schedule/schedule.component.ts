import { ChangeDetectionStrategy, Component, OnInit, ViewChild, ViewEncapsulation } from '@angular/core';
import { CalendarDateFormatter, CalendarEvent as CalendarEventBase, DAYS_OF_WEEK } from 'angular-calendar';
import { Observable, Subject } from 'rxjs/index';
import { CustomDateFormatter } from '../../../core/date-formatter.provider';
import { ScheduleEditLessonComponent } from './edit-lesson/edit-lesson.component';
import { CalendarMode, colors, GroupData, Lesson, TimeDto, UserRole } from '../../../../api';
import { DateService } from '../../../core/date.service';
import { GroupBrowseService } from '../group-browse.service';
import { ManagedComponent } from '../../../shared/managed-component';
import { mergeMap, takeUntil, tap } from 'rxjs/internal/operators';
import { SpinnerService } from '../../../core/spinner.service';
import { GroupsService } from '../../../core/services/groups.service';
import { findById } from '../../../shared/utils/filters-utils';
import { UserService } from '../../../core/user.service';

interface CalendarEvent extends CalendarEventBase {
  lesson: Lesson;
}

interface CalendarClick {
  event: CalendarEvent;
}

@Component({
  selector: 'app-schedule',
  templateUrl: './schedule.component.html',
  styleUrls: ['./schedule.component.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    {
      provide: CalendarDateFormatter,
      useClass: CustomDateFormatter
    }
  ],
  encapsulation: ViewEncapsulation.None
})
export class GroupScheduleComponent extends ManagedComponent implements OnInit {

  view: CalendarMode = CalendarMode.week;

  viewDate: Date = new Date();

  events: CalendarEvent[] = [];

  lessons: Lesson[] = [];

  refresh: Subject<any> = new Subject();

  locale = 'ru';

  weekStartsOn: number = DAYS_OF_WEEK.MONDAY;

  weekendDays: number[] = [DAYS_OF_WEEK.SATURDAY, DAYS_OF_WEEK.SUNDAY];

  group: GroupData;

  activeDayIsOpen = false;

  @ViewChild(ScheduleEditLessonComponent) lessonEdit: ScheduleEditLessonComponent;

  constructor(
    private dateService: DateService,
    private spinner: SpinnerService,
    private groupService: GroupsService,
    private groupBrowseService: GroupBrowseService,
    private userService: UserService
  ) {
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
    this.spinner.show();
    this.groupBrowseService
      .getGroup()
      .pipe(
        tap(group => this.group = group),
        mergeMap(group => this.loadLessons(group.id)),
        takeUntil(this.destroyed)
      )
      .subscribe(() => this.spinner.hide(), () => this.spinner.hide());
  }

  loadLessons(groupId: number): Observable<Lesson[]> {
    return this.groupService
      .getLessonsGroup(groupId)
      .pipe(
        tap(list => {
          this.lessons = list;
          this.gen();
        })
      );
  }

  addLesson(): void {
    this.lessonEdit.open();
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

  genEventsFromSchedule(lesson: Lesson): CalendarEvent[] {

    const list: CalendarEvent[] = [];

    if (!lesson.is_regular) {

      const dateDto = lesson.date;
      list.push({
        title: `${this.getStringTime(lesson.time_start)}-${this.getStringTime(lesson.time_end)}`,
        color: colors.blue,
        start: this.dateService.getDateFromDto(dateDto, lesson.time_start),
        end: this.dateService.getDateFromDto(dateDto, lesson.time_end),
        lesson: lesson
      });

    } else {

      for (let week = 0; week < 5; week++) {

        const date = new Date(this.viewDate.getTime());

        date.setDate(date.getDay() + week * 7);

        const dateDto = this.dateService.getDtoFromWeek(lesson.day_week, date);

        list.push({
          title: `${this.getStringTime(lesson.time_start)}-${this.getStringTime(lesson.time_end)}`,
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
    if (this.userService.currentRole !== UserRole.corporate) {
      this.lessonEdit.open(event.event.lesson);
    }
  }

  onEventDelete(id: number): void {
    const index = this.lessons.findIndex(it => it.id === id);
    this.lessons.splice(index, 1);
    this.gen();
  }

  onEventUpdate(id: number): void {
    this.loadLesson(id)
      .subscribe(lesson => {
        const index = this.lessons.findIndex(findById(id));
        this.lessons[index] = lesson;
        this.gen();
      });
  }

  onEventAdd(id: number): void {
    this.loadLesson(id)
      .subscribe(lesson => {
        this.lessons.push(lesson);
        this.gen();
      });
  }

  loadLesson(id: number): Observable<Lesson> {
    this.spinner.show();
    return this.groupService
      .getLesson(id)
      .pipe(tap(
        () => this.spinner.hide(),
        () => this.spinner.hide()
      ));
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

}




