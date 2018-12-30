import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { BaseResponse, Lead, LeadStatus, Source, Student } from '../../../api';
import { ModalComponent } from '../../shared/modal/modal.component';
import { EventSave } from '../../students/edit/edit.component';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { LeadsService, LeadsStatuses } from '../leads.service';
import { StudentService } from '../../students/student.service';
import { DateService } from '../../core/date.service';
import { SourcesService } from '../../core/services/sources.service';
import { Observable } from 'rxjs/index';
import { tap } from 'rxjs/internal/operators';
import { NoticeService } from '../../shared/notice.service';

@Component({
  selector: 'app-leads-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.css']
})
export class LeadsEditComponent {

  form: FormGroup;

  lead: Lead = null;

  statuses = LeadsStatuses;

  sources: Source[] = [];

  students: Student[];

  @ViewChild(ModalComponent) modal: ModalComponent;

  @Output() save = new EventEmitter<EventSave>();

  constructor(private fb: FormBuilder,
              private studentService: StudentService,
              private dateService: DateService,
              private sourcesServices: SourcesService,
              private leadsService: LeadsService,
              private noticeService: NoticeService) {
    this.initForm();
  }

  initForm(): void {
    this.form = this.fb.group({
      comment: '',
      date_create: null,
      name: '',
      phone: null,
      sources: null,
      status: LeadStatus.new,
      student_id: null,
    });
  }

  open(lead?: Lead): void {
    this.modal.open();
    this.form.reset();
    this.init(lead);
  }

  init(lead: Lead): void {
    if (lead) {
      this.lead = lead;
      assignDataToForm(lead, this.form);
    } else {
      this.lead = null;
      assignDataToForm({
        date_create: this.dateService.getDtoNow(),
        status: LeadStatus.new
      }, this.form);
    }

    this.studentService
      .getFullList()
      .subscribe(list => this.students = list);

    this.sourcesServices
      .getList()
      .subscribe(list => this.sources = list);
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.addOrUpdate(this.form.getRawValue())
      .subscribe(
        () => {
          this.close();
        },
        error => {
          this.noticeService.error('Ошибка сохранения');
        }
      );
  }

  addOrUpdate(form: Lead): Observable<BaseResponse> {
    if (this.lead) {
      return this.leadsService.update(form, this.lead.id)
        .pipe(
          tap(() => this.save.emit())
        );
    } else {
      return this.leadsService.add(form)
        .pipe(
          tap(result => this.save.emit(result.id))
        );
    }
  }

}
