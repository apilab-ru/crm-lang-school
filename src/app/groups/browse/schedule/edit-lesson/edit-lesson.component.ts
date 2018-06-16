import { Component, OnInit, ViewChild } from '@angular/core';
import { ModalComponent } from '../../../../shared/modal/modal.component';

@Component({
  selector: 'app-schedule-edit-lesson',
  templateUrl: './edit-lesson.component.html',
  styleUrls: ['./edit-lesson.component.css']
})
export class ScheduleEditLessonComponent implements OnInit {

  @ViewChild(ModalComponent) modal: ModalComponent;

  weekDays = [
    'Понедельник',
    'Вторник',
    'Среда',
    'Четверг',
    'Пятница',
    'Суббота',
    'Воскресенье'
  ];

  constructor() {
  }

  ngOnInit() {
  }

  open(): void {
    this.modal.open();
  }

  close(): void {
    this.modal.close();
  }

}
