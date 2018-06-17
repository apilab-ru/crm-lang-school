import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { ModalComponent } from '../../../../shared/modal/modal.component';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ScheduleItem } from '../schedule.component';
import { assignDataToForm } from '../../../../shared/forms/form-utils';

@Component({
  selector: 'app-schedule-edit-lesson',
  templateUrl: './edit-lesson.component.html',
  styleUrls: ['./edit-lesson.component.scss']
})
export class ScheduleEditLessonComponent implements OnInit {

  @ViewChild(ModalComponent) modal: ModalComponent;

  @Output() eventUpdate = new EventEmitter<ScheduleItem>();

  @Output() eventAdd = new EventEmitter<ScheduleItem>();

  @Output() eventDelete = new EventEmitter<number>();

  weekDays = [
    'Понедельник',
    'Вторник',
    'Среда',
    'Четверг',
    'Пятница',
    'Суббота',
    'Воскресенье'
  ];

  schedule: ScheduleItem;

  form: FormGroup;

  constructor(private fb: FormBuilder) {
    this.form = this.fb.group({
      day_week: '',
      date: '',
      time_start: null,
      time_end: null,
      is_regular: false
    });
  }

  ngOnInit() {
  }

  open(schedule?: ScheduleItem): void {
    this.modal.open();
    this.init(schedule);
  }

  init(schedule?: ScheduleItem): void {
    this.form.reset();
    if (schedule) {
      this.schedule = schedule;
      assignDataToForm(schedule, this.form);
    } else {
      this.schedule = null;
    }
  }

  get isRegular(): boolean {
    return this.form.value.is_regular;
  }

  close(): void {
    this.modal.close();
  }

  send(): void {

  }

}
