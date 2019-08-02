import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { ModalComponent } from '../../shared/modal/modal.component';
import { FormBuilder, FormGroup } from '@angular/forms';
import {
  BaseResponse,
  Category,
  Group,
  Lang,
  Lead,
  Level,
  Sex,
  Source,
  Student,
  STUDENT_TYPE_LIST,
  StudentForm,
  StudentType,
  User,
  UserRole
} from '../../../api';
import { SourcesService } from '../../core/services/sources.service';
import { StudentService } from '../../core/services/student.service';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { Observable, of } from 'rxjs';
import { finalize, map, mergeMap, take, tap } from 'rxjs/internal/operators';
import { LangsService } from '../../core/services/langs.service';
import { CategoriesService } from '../../core/services/categories.service';
import { LevelsService } from '../../core/services/levels.service';
import { NoticeService } from '../../shared/notice.service';
import { SpinnerService } from '../../core/spinner.service';
import { findById } from '../../shared/utils/filters-utils';
import { GroupsService } from '../../core/services/groups.service';
import { LeadsService } from '../../core/services/leads.service';
import { UsersService } from '../../users/users.service';

export type EventSave = number | null;

@Component({
  selector: 'app-students-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class StudentsEditComponent implements OnInit {

  categories: Category[];

  form: FormGroup;

  groups: Group[];

  langs: Lang[];

  levels: Level[];

  sources: Source[];

  student: Student = null;

  lead: Lead;

  userList: User[];

  corporateUserList: User[];

  @Output() save = new EventEmitter<EventSave>();

  @Input() addGroups = true;

  readonly typeList = STUDENT_TYPE_LIST;

  @ViewChild(ModalComponent) private modal: ModalComponent;

  constructor(
    private categoriesService: CategoriesService,
    private fb: FormBuilder,
    private groupsService: GroupsService,
    private langsService: LangsService,
    private leadsService: LeadsService,
    private levelsService: LevelsService,
    private noticeService: NoticeService,
    private sourceService: SourcesService,
    private spinner: SpinnerService,
    private studentService: StudentService,
    private usersService: UsersService
  ) {
    this.initForm();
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

  get isCorporate(): boolean {
    return this.form && this.form.get('type').value === StudentType.corporate;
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

    this.usersService
      .getList()
      .subscribe(list => {
        this.userList = list;
        this.corporateUserList = list.filter(user => user.role === UserRole.corporate);
      });
  }

  init(student?: Student): void {
    if (student) {
      this.student = student;
      assignDataToForm(student, this.form);
    } else {
      this.student = null;
      assignDataToForm({
        sex: Sex.male,
        type: StudentType.simple,
        loyalty: 5
      }, this.form);
    }
  }

  initForm(): void {
    this.form = this.fb.group({
      address: '',
      birthday: null,
      category_id: '',
      contract_number: '',
      email: '',
      groups: null,
      lang_id: '',
      level_id: '',
      loyalty: 5,
      name: '',
      parent_name: '',
      parent_phone: '',
      passport: '',
      password: '',
      phone: '',
      school: '',
      sex: null,
      sources: '',
      type: null,
      corporate_manager: null
    });
  }

  open(student?: Student): void {
    this.modal.open();
    this.form.reset();
    this.init(student);

    if (student) {
      this.spinner.show();
      this.studentService
        .loadGroups(student.id)
        .pipe(finalize(() => this.spinner.hide()))
        .subscribe(groups => {
          this.form.patchValue({
            groups: groups.map(gr => gr.id)
          });
        });
    }

    if (this.addGroups) {
      this.groupsService
        .getList()
        .subscribe(groups => this.groups = groups);
    }
  }

  openFromLead(lead: Lead): void {
    this.lead = lead;

    this.open({
      id: null,
      name: lead.name,
      type: StudentType.simple,
      phone: lead.phone,
      sex: null,
      birthday: null,
      address: null,
      sources: null,
      lang_id: null,
      level_id: null,
      loyalty: 5,
      category_id: null,
      parent_name: null,
      parent_phone: null,
      school: null,
      passport: null,
      contract_number: null,
      email: null,
      role: UserRole.student,
      corporate_manager: null
    });
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.spinner.show();

    const form = this.form.getRawValue();

    this.addOrUpdate(form)
      .pipe(take(1))
      .subscribe(result => {
        this.close();
        this.spinner.hide();
      }, error => {
        this.spinner.hide();
      });
  }

  addOrUpdate(form: StudentForm): Observable<BaseResponse> {
    if (this.student && this.student.id) {
      return this.studentService.updateStudent(form, this.student.id)
        .pipe(
          tap(result => this.save.emit(null)),
          tap(() => this.noticeService.complete('Ученик сохранён'))
        );
    } else {
      return this.studentService.addStudent(form)
        .pipe(
          mergeMap(result => this.postAddProcessing(result)),
          tap(result => this.save.emit(result.id)),
          tap(() => this.noticeService.complete('Ученик добавлен'))
        );
    }
  }

  private postAddProcessing(result: BaseResponse): Observable<BaseResponse> {
    if (this.lead) {
      return this.leadsService
        .update({
          comment: this.lead.comment,
          date_change: this.lead.date_change,
          date_create: this.lead.date_create,
          email: this.lead.email,
          id: this.lead.id,
          name: this.lead.name,
          phone: this.lead.phone,
          sources: this.lead.sources,
          status: this.lead.status,
          student_id: result.id
        }, this.lead.id)
        .pipe(
          map(() => result)
        );
    }
    return of(result);
  }

}
