import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { BaseResponse, LeadStatusDto } from '../../../api';
import { LeadsService } from '../../core/services/leads.service';
import { ModalComponent } from '../../shared/modal/modal.component';
import { Observable } from 'rxjs';
import { finalize, tap } from 'rxjs/operators';
import { NoticeService } from '../../shared/notice.service';

@Component({
  selector: 'app-status-edit',
  templateUrl: './status-edit.component.html',
  styleUrls: ['./status-edit.component.scss']
})
export class StatusEditComponent {

  form: FormGroup;
  status: LeadStatusDto;
  statusList: LeadStatusDto[];
  isLoad = false;

  @ViewChild(ModalComponent) private modal: ModalComponent;
  @Output() updateStatus = new EventEmitter<BaseResponse>();

  constructor(
    private fb: FormBuilder,
    private leadsService: LeadsService,
    private notice: NoticeService,
  ) {
    this.form = this.fb.group({
      name: '',
      parent: ''
    });
  }

  close(): void {
    this.modal.close();
  }

  open(item?: LeadStatusDto): void {
    this.loadStatusList(item);
    this.status = item;
    this.form.reset(item);
    this.modal.open();
  }

  send(): void {
    this.isLoad = true;
    const form = this.form.getRawValue();
    (this.status
      ? this.editStatus(form, this.status.id)
      : this.addStatus(form))
      .pipe(finalize(() => this.isLoad = false))
      .subscribe(res => {
        this.close();
        this.updateStatus.emit(res);
      });
  }

  private loadStatusList(item?: LeadStatusDto): void {
    this.isLoad = true;
    this.leadsService
      .getStatusList()
      .subscribe(list => this.statusList = list.filter(it => !item || it.id !== item.id));
  }

  private addStatus(form: LeadStatusDto): Observable<BaseResponse> {
    return this.leadsService
      .addStatus(form)
      .pipe(tap(() => this.notice.complete('Статус добавлен')));
  }

  private editStatus(form: LeadStatusDto, id: number): Observable<BaseResponse> {
    return this.leadsService
      .editStatus(form, id)
      .pipe(tap(() => this.notice.complete('Статус изменён')));
  }

}
