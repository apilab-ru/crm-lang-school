import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { BaseResponse, Source } from '../../../api';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { SourcesService } from '../../core/services/sources.service';
import { EventSave } from '../../students/edit/edit.component';
import { ModalComponent } from '../../shared/modal/modal.component';
import { Observable } from 'rxjs';
import { SpinnerService } from '../../core/spinner.service';
import { finalize } from 'rxjs/operators';
import { NoticeService } from '../../shared/notice.service';

@Component({
  selector: 'app-source-edit',
  templateUrl: './source-edit.component.html',
  styleUrls: ['./source-edit.component.scss']
})
export class SourceEditComponent {

  form: FormGroup;
  source: Source = null;

  @Output() save = new EventEmitter<EventSave>();

  @ViewChild(ModalComponent) private modal: ModalComponent;

  constructor(
    private fb: FormBuilder,
    private sourcesService: SourcesService,
    private spinner: SpinnerService,
    private notice: NoticeService,
  ) {
    this.form = this.fb.group({
      name: ''
    });
  }

  open(source?: Source): void {
    this.modal.open();
    this.init(source);
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    const form = this.form.getRawValue();
    this.spinner.show();
    this.addOrUpdate(form)
      .pipe(finalize(() => this.spinner.hide()))
      .subscribe(response => {
        this.save.emit(response.id);
        this.notice.complete(this.getMessage());
        this.close();
      });
  }

  private getMessage(): string {
    return this.source ? 'Источник сохранён' : 'Источник добавлен';
  }

  private addOrUpdate(form: Source): Observable<BaseResponse> {
    return this.source
      ? this.sourcesService.editSource(form, this.source.id)
      : this.sourcesService.addSource(form);
  }

  private init(source?: Source): void {
    this.source = source;
    this.form.reset();
    if (source) {
      assignDataToForm(source, this.form);
    }
  }

}
