import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ModalComponent } from '../../shared/modal/modal.component';
import { GroupsService } from '../../core/services/groups.service';
import { BaseResponse, Course, Group, GROUP_TYPE_VISIT, Lang, Level, Teacher } from '../../../api';
import { LevelsService } from '../../core/services/levels.service';
import { TeachersService } from '../../teachers/teachers.service';
import { CoursesService } from '../../core/services/courses.service';
import { take, tap } from 'rxjs/internal/operators';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { LangsService } from '../../core/services/langs.service';
import { Observable } from 'rxjs';
import { NoticeService } from '../../shared/notice.service';
import { GroupStatuses } from '../group.statuses';

type EventSave = number | null;

@Component({
  selector: 'app-groups-edit',
  templateUrl: './edit.component.html',
})
export class GroupsEditComponent implements OnInit {

  @ViewChild(ModalComponent) modal: ModalComponent;

  statuses = GroupStatuses;

  levels: Level[] = [];

  teachers: Teacher[] = [];

  langs: Lang[] = [];

  courses: Course[] = [];

  group: Group = null;

  form: FormGroup;

  typeVisitList = GROUP_TYPE_VISIT;

  @Output() save = new EventEmitter<EventSave>();

  constructor(private fb: FormBuilder,
              private levelsService: LevelsService,
              private teachersService: TeachersService,
              private coursesService: CoursesService,
              private langsService: LangsService,
              private noticeService: NoticeService,
              private groupService: GroupsService) {
    this.initForm();
  }

  ngOnInit(): void {
    this.levelsService
      .getList()
      .pipe(take(1))
      .subscribe(list => this.levels = list);

    this.teachersService
      .getFullList()
      .pipe(take(1))
      .subscribe(list => this.teachers = list);

    this.coursesService
      .getFullList()
      .pipe(take(1))
      .subscribe(list => this.courses = list);

    this.langsService
      .getFullList()
      .pipe(take(1))
      .subscribe(list => this.langs = list);
  }

  initForm(): void {
    this.form = this.fb.group({
      name: '',
      status: null,
      level_id: null,
      lang_id: null,
      date_start: null,
      date_end: null,
      teacher_id: null,
      course_id: null,
      cost: null,
      note: null,
      address: null,
      type_visit: null,
    });
  }

  open(group?: Group): void {
    this.modal.open();
    this.form.reset();
    this.init(group);
  }

  close(): void {
    this.modal.close();
  }

  init(group: Group): void {
    if (group) {
      this.group = group;
      assignDataToForm(group, this.form);
    } else {
      this.group = null;
    }
  }

  send(): void {
    const form = this.form.value;
    this.addOrSave(form)
      .pipe(take(1))
      .subscribe(result => {
        this.close();
      }, error => {
        this.noticeService.error(error);
      });
  }

  addOrSave(form: Group): Observable<BaseResponse> {
    if (this.group) {
      return this.groupService.update(form, this.group.id)
        .pipe(
          tap(() => this.save.emit()),
          tap(() => this.noticeService.complete('Группа сохранена'))
        );
    } else {
      return this.groupService.add(form)
        .pipe(
          tap(response => this.save.emit(response.id)),
          tap(() => this.noticeService.complete('Группа добавлена'))
        );
    }
  }

}
