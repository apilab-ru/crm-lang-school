import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { ModalComponent } from '../../../../shared/modal/modal.component';
import { FormBuilder, FormGroup } from '@angular/forms';
import { assignDataToForm } from '../../../../shared/forms/form-utils';
import { SpinnerService } from '../../../../core/spinner.service';
import { GroupsService } from '../../../../core/services/groups.service';
import { Observable } from 'rxjs/index';
import { BaseResponse, GroupData, Lesson } from '../../../../../api';
import { GroupBrowseService } from '../../group-browse.service';
import { takeUntil, tap } from 'rxjs/internal/operators';
import { ManagedComponent } from '../../../../shared/managed-component';
import { NoticeService } from '../../../../shared/notice.service';

@Component({
  selector: 'app-schedule-edit-lesson',
  templateUrl: './edit-lesson.component.html',
  styleUrls: ['./edit-lesson.component.scss']
})
export class ScheduleEditLessonComponent extends ManagedComponent implements OnInit {

  @ViewChild(ModalComponent) modal: ModalComponent;

  @Output() eventUpdate = new EventEmitter<number>();

  @Output() eventAdd = new EventEmitter<number>();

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

  lesson: Lesson;

  form: FormGroup;

  group: GroupData;

  constructor(private fb: FormBuilder,
              private groupService: GroupsService,
              private groupBrowseService: GroupBrowseService,
              private notice: NoticeService,
              private spinner: SpinnerService) {
    super();
    this.form = this.fb.group({
      day_week: '',
      date: '',
      time_start: null,
      time_end: null,
      is_regular: false
    });
  }

  ngOnInit(): void {
    this.groupBrowseService
      .getGroup()
      .pipe(takeUntil(this.destroyed))
      .subscribe(group => this.group = group);
  }

  open(schedule?: Lesson): void {
    this.modal.open();
    this.init(schedule);
  }

  init(schedule?: Lesson): void {
    this.form.reset();
    if (schedule) {
      this.lesson = schedule;
      assignDataToForm(schedule, this.form);
    } else {
      this.lesson = null;
      assignDataToForm({
        is_regular: true
      }, this.form);
    }
  }

  get isRegular(): boolean {
    return this.form.value.is_regular;
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    const form = this.form.getRawValue();
    this.spinner.show();
    this.addOrUpdate(form)
      .subscribe(() => {
        this.spinner.hide();
        this.close();
      }, error => {
        this.spinner.hide();
      });
  }

  addOrUpdate(form: Lesson): Observable<BaseResponse> {
    if (this.lesson) {
      form.group_id = this.group.id;
      return this.groupService.updateLesson(form, this.lesson.id)
        .pipe(
          tap(() => this.notice.complete('Занятие сохранено')),
          tap(() => this.eventUpdate.emit(this.lesson.id))
        );
    } else {
      return this.groupService.addLesson(form, this.group.id)
        .pipe(
          tap(() => this.notice.complete('Занятие добавлено')),
          tap(result => this.eventAdd.emit(result.id))
        );
    }
  }

}
