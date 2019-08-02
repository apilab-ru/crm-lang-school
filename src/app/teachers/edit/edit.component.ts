import { Component, EventEmitter, Output, ViewChild, ViewEncapsulation } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { BaseResponse, Category, Course, Lang, TeacherDetail } from '../../../api';
import { EventSave } from '../../students/edit/edit.component';
import { ModalComponent } from '../../shared/modal/modal.component';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { take, tap } from 'rxjs/internal/operators';
import { forkJoin, Observable } from 'rxjs';
import { TeachersService } from '../teachers.service';
import { NoticeService } from '../../shared/notice.service';
import { SpinnerService } from '../../core/spinner.service';
import { LangsService } from '../../core/services/langs.service';
import { CategoriesService } from '../../core/services/categories.service';
import { CoursesService } from '../../core/services/courses.service';

@Component({
  selector: 'app-teachers-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.css'],
  encapsulation: ViewEncapsulation.None
})
export class TeachersEditComponent {

  form: FormGroup;

  teacher: TeacherDetail = null;

  langs: Lang[];

  courses: Course[];

  categories: Category[];

  @Output() save = new EventEmitter<EventSave>();

  @ViewChild(ModalComponent) modal: ModalComponent;

  constructor(private fb: FormBuilder,
              private teachersService: TeachersService,
              private spinner: SpinnerService,
              private langsService: LangsService,
              private categoriesService: CategoriesService,
              private coursesService: CoursesService,
              private noticeService: NoticeService) {
    this.initForm();
  }

  initForm(): void {
    this.form = this.fb.group({
      name: '',
      email: '',
      password: '',
      phone: '',
      description: '',
      birthday: '',
      employment_date: '',
      sex: '',
      courses: null,
      langs: null,
      categories: null
    });
  }

  init(teacher?: TeacherDetail): void {
    if (teacher) {
      this.teacher = teacher;
      assignDataToForm(teacher, this.form);
    } else {
      this.teacher = null;
    }
    this.spinner.show();
    forkJoin(
      this.langsService.getFullList(),
      this.categoriesService.getList(),
      this.coursesService.getFullList()
    ).subscribe(data => {
      [
        this.langs,
        this.categories,
        this.courses
      ] = data;
      this.spinner.hide();
    });
  }

  open(teacher?: TeacherDetail): void {
    this.modal.open();
    this.form.reset();
    this.init(teacher);
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.spinner.show();
    this.addOrUpdate(this.form.value)
      .pipe(take(1))
      .subscribe(result => {
        this.close();
        this.spinner.hide();
      }, error => {
        this.spinner.hide();
      });
  }

  addOrUpdate(form: TeacherDetail): Observable<BaseResponse> {
    if (this.teacher) {
      return this.teachersService.updateTeacher(form, this.teacher.id)
        .pipe(
          tap(result => this.save.emit(null)),
          tap(() => this.noticeService.complete('Педагог сохранён'))
        );
    } else {
      return this.teachersService.addTeacher(form)
        .pipe(
          tap(result => this.save.emit(result.id)),
          tap(() => this.noticeService.complete('Педагог добавлен'))
        );
    }
  }

}
