import { ChangeDetectionStrategy, Component, ViewChild } from '@angular/core';
import {
  CalendarDateFormatter,
  CalendarEvent as CalendarEventBase,
  CalendarEventAction,
  DAYS_OF_WEEK
} from 'angular-calendar';
import { Subject } from 'rxjs/index';
import { addDays, addHours, endOfDay, endOfMonth, isSameDay, isSameMonth, startOfDay, subDays } from 'date-fns';
import { CustomDateFormatter } from './date-formatter.provider';
import { ScheduleEditLessonComponent } from './edit-lesson/edit-lesson.component';
import { DateDto, TimeDto } from '../../../api';
import { DateService } from '../../../core/date.service';

interface CalendarEvent extends CalendarEventBase {
  schedule: ScheduleItem;
}

interface CalendarClick {
  event: CalendarEvent;
}

enum CalendarMode {
  month = 'month',
  week = 'week',
  day = 'day'
}

const colors: any = {
  red: {
    primary: '#ad2121',
    secondary: '#FAE3E3'
  },
  blue: {
    primary: '#1e90ff',
    secondary: '#D1E8FF'
  },
  yellow: {
    primary: '#e3bc08',
    secondary: '#FDF1BA'
  }
};

export interface ScheduleItem {
  is_regular: boolean;
  time_start: TimeDto;
  time_end: TimeDto;
  day_week?: number;
  date?: DateDto;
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
export class GroupScheduleComponent {

  view: CalendarMode = CalendarMode.week;

  viewDate: Date = new Date();

  events: CalendarEvent[] = [];
  actions: CalendarEventAction[] = [
    {
      label: '<i class="fa fa-fw fa-pencil"></i>',
      onClick: ({ event }: { event: CalendarEvent }): void => {
        this.handleEvent('Edited', event);
      }
    },
    {
      label: '<i class="fa fa-fw fa-times"></i>',
      onClick: ({ event }: { event: CalendarEvent }): void => {
        this.events = this.events.filter(iEvent => iEvent !== event);
        this.handleEvent('Deleted', event);
      }
    }
  ];
  schedules: ScheduleItem[] = [
    {
      day_week: 1,
      is_regular: true,
      time_start: {
        hour: 8,
        minute: 30
      },
      time_end: {
        hour: 9,
        minute: 0
      }
    },
    {
      day_week: 3,
      is_regular: true,
      time_start: {
        hour: 10,
        minute: 30
      },
      time_end: {
        hour: 11,
        minute: 0
      }
    },
    {
      day_week: 7,
      is_regular: true,
      time_start: {
        hour: 8,
        minute: 30
      },
      time_end: {
        hour: 9,
        minute: 0
      }
    }
  ];
  refresh: Subject<any> = new Subject();
  locale = 'ru';
  weekStartsOn: number = DAYS_OF_WEEK.MONDAY;
  weekendDays: number[] = [DAYS_OF_WEEK.FRIDAY, DAYS_OF_WEEK.SATURDAY];
  @ViewChild(ScheduleEditLessonComponent) lessonEdit: ScheduleEditLessonComponent;

  constructor(private dateService: DateService) {
    this.gen();
  }

  addLesson(): void {
    this.lessonEdit.open();
  }

  handleEvent(action: string, event: CalendarEvent): void {
    /*this.modalData = { event, action };
    this.modal.open(this.modalContent, { size: 'lg' });*/
  }

  onAddEvent(schedule: ScheduleItem): void {
    this.schedules.push(schedule);
    this.gen();
  }

  onViewDateChange(): void {
    this.gen();
  }

  gen(): void {
    this.events = [];
    this.schedules.forEach(it => {
      this.events.push(... this.genEventsFromSchedule(it));
    });
    this.refresh.next();
  }

  genEventsFromSchedule(schedule: ScheduleItem): CalendarEvent[] {

    const list: CalendarEvent[] = [];

    if (!schedule.is_regular) {

      const dateDto = schedule.date;
      list.push({
        title: `${this.getStringTime(schedule.time_start)}-${this.getStringTime(schedule.time_end)}`,
        color: colors.yellow,
        start: this.dateService.getDateFromDto(dateDto, schedule.time_start),
        end: this.dateService.getDateFromDto(dateDto, schedule.time_end),
        schedule
      });

    } else {

      for (let week = 0; week < 5; week++) {

        const date = new Date(this.viewDate.getTime());

        date.setDate(date.getDay() + week * 7);

        const dateDto = this.dateService.getDtoFromWeek(schedule.day_week, date);

        list.push({
          title: `${this.getStringTime(schedule.time_start)}-${this.getStringTime(schedule.time_end)}`,
          color: colors.yellow,
          start: this.dateService.getDateFromDto(dateDto, schedule.time_start),
          end: this.dateService.getDateFromDto(dateDto, schedule.time_end),
          schedule
        });

      }
    }

    return list;
  }

  getStringTime(time: TimeDto): string {
    return this.dateService.timeToString(time);
  }

  eventClicked(event: CalendarClick): void {
    this.lessonEdit.open(event.event.schedule);
  }

}




