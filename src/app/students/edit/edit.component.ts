import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { ModalComponent } from '../../shared/modal/modal.component';
import { FormBuilder, FormGroup } from '@angular/forms';
import { BaseResponse, Category, Lang, Level, Sex, Source, Student } from '../../api';
import { SourcesService } from '../../core/services/sources.service';
import { StudentService } from '../student.service';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { Observable } from 'rxjs/index';
import { take, tap } from 'rxjs/internal/operators';
import { LangsService } from '../../langs/langs.service';
import { CategoriesService } from '../../core/services/categories.service';
import { LevelsService } from '../../core/services/levels.service';
import { NoticeService } from '../../shared/notice.service';
import { SpinnerService } from '../../core/spinner.service';
import { findById } from '../../shared/utils/filters-utils';

export type EventSave = number | null;

@Component({
  selector: 'app-students-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class StudentsEditComponent implements OnInit {

  form: FormGroup;

  sources: Source[];

  langs: Lang[];

  categories: Category[];

  levels: Level[];

  student: Student = null;

  @Output() save = new EventEmitter<EventSave>();

  @ViewChild(ModalComponent) modal: ModalComponent;

  constructor(private fb: FormBuilder,
              private sourceService: SourcesService,
              private studentService: StudentService,
              private langsService: LangsService,
              private categoriesService: CategoriesService,
              private noticeService: NoticeService,
              private spinner: SpinnerService,
              private levelsService: LevelsService) {
    this.initForm();
  }

  ngOnInit(): void {
    this.sourceService
      .getList()
      .subscribe(list => this.sources = list);

    this.langsService
      .getList()
      .subscribe(list => this.langs = list);

    this.categoriesService
      .getList()
      .subscribe(list => this.categories = list);

    this.levelsService
      .getList()
      .subscribe(list => this.levels = list);
  }

  init(student?: Student): void {
    if (student) {
      this.student = student;
      assignDataToForm(student, this.form);
    } else {
      this.student = null;
      assignDataToForm({
        sex: Sex.male,
        loyalty: 5
      }, this.form);
    }
  }

  initForm(): void {
    this.form = this.fb.group({
      name: '',
      email: '',
      password: '',
      phone: '',
      sex: Sex.male,
      birthday: null,
      address: '',
      sources: '',
      lang_id: '',
      level_id: '',
      category_id: '',
      loyalty: 5,
      parent_name: '',
      parent_phone: '',
      school: '',
      passport: '',
      contract_number: ''
    });
  }

  open(student?: Student): void {
    this.modal.open();
    this.form.reset();
    this.init(student);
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

  addOrUpdate(form: Student): Observable<BaseResponse> {
    if (this.student) {
      return this.studentService.updateStudent(form, this.student.id)
        .pipe(
          tap(result => this.save.emit(null)),
          tap(() => this.noticeService.complete('Ученик сохранён'))
        );
    } else {
      return this.studentService.addStudent(form)
        .pipe(
          tap(result => this.save.emit(result.id)),
          tap(() => this.noticeService.complete('Ученик добавлен'))
        );
    }
  }

  get isCatSchool(): boolean {
    if (!this.categories) {
      return false;
    }
    const cat = this.categories.find(findById(this.form.value.category_id));
    return cat ? cat.age === 17 : false;
  }

  get isPreschooler(): boolean {
    if (!this.categories) {
      return false;
    }
    const cat = this.categories.find(findById(this.form.value.category_id));
    return cat ? cat.age === 7 : false;
  }

  get isAdult(): boolean {
    if (!this.categories) {
      return false;
    }
    const cat = this.categories.find(findById(this.form.value.category_id));
    return cat ? cat.age === 18 : false;
  }

}
