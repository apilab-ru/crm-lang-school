import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { ModalComponent } from '../../shared/modal/modal.component';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { FormBuilder, FormGroup } from '@angular/forms';
import { BaseResponse, Course, Lang, Link } from '../../../api';
import { map, mergeMap, take, tap } from 'rxjs/internal/operators';
import { CoursesService } from '../../courses/courses.service';
import { Observable } from 'rxjs';
import { NoticeService } from '../../shared/notice.service';
import { EventSave } from '../../students/edit/edit.component';
import { LangsService } from '../../langs/langs.service';
import { SpinnerService } from '../../core/spinner.service';

@Component({
  selector: 'app-courses-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class CoursesEditComponent implements OnInit {

  form: FormGroup;

  course: Course = null;

  langs: Lang[] = [];

  @Output() save = new EventEmitter<EventSave>();

  @ViewChild(ModalComponent) modal: ModalComponent;

  constructor(
    private coursesService: CoursesService,
    private fb: FormBuilder,
    private langsService: LangsService,
    private noticeService: NoticeService,
    private spinner: SpinnerService,
  ) {
    this.initForm();
  }

  ngOnInit(): void {
    this.langsService
      .getFullList()
      .pipe(take(1))
      .subscribe(list => this.langs = list);
  }

  initForm(): void {
    this.form = this.fb.group({
      name: '',
      lang_id: '',
      lessons: '',
      total_price: '',
      description: ''
    });
  }

  init(course?: Course): void {
    if (course) {
      this.course = course;
      assignDataToForm(course, this.form);
    } else {
      this.course = null;
    }
  }

  open(course?: Course): void {
    this.modal.open();
    this.form.reset();
    this.init(course);
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.addOrUpdate(this.form.value)
      .subscribe(() => {
        this.close();
      }, error => {
        this.noticeService.error(error);
      });
  }

  addOrUpdate(form: Course): Observable<BaseResponse> {
    if (this.course) {
      return this.coursesService.update(form, this.course.id)
        .pipe(
          tap(result => this.save.emit(null)),
          tap(() => this.noticeService.complete('Курс сохранён'))
        );
    } else {
      return this.coursesService.add(form)
        .pipe(
          tap(result => this.save.emit(result.id)),
          tap(() => this.noticeService.complete('Курс добавлен'))
        );
    }
  }
}

