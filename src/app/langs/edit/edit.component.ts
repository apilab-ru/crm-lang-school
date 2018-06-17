import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { BaseResponse, Lang, Student } from '../../api';
import { ModalComponent } from '../../shared/modal/modal.component';
import { EventSave } from '../../students/edit/edit.component';
import { assignDataToForm } from '../../shared/forms/form-utils';
import { take, tap } from 'rxjs/internal/operators';
import { Observable } from 'rxjs/index';
import { LangsService } from '../langs.service';
import {NoticeService} from '../../shared/notice.service';

@Component({
  selector: 'app-langs-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.css']
})
export class LangsEditComponent implements OnInit {

  form: FormGroup;

  lang: Lang = null;

  @ViewChild(ModalComponent) modal: ModalComponent;

  @Output() save = new EventEmitter<EventSave>();

  constructor(private fb: FormBuilder,
              private langsService: LangsService,
              private noticeService: NoticeService) {
    this.initForm();
  }

  ngOnInit() {
  }

  initForm(): void {
    this.form = this.fb.group({
      name: ''
    });
  }

  init(lang?: Lang): void {
    if (lang) {
      this.lang = lang;
      assignDataToForm(lang, this.form);
    } else {
      this.lang = null;
    }
  }

  open(lang?: Lang): void {
    this.modal.open();
    this.form.reset();
    this.init(lang);
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.addOrUpdate(this.form.value)
      .pipe(take(1))
      .subscribe(result => {
        this.close();
      }, error => {
        this.noticeService.error('Ошибка');
      });
  }

  addOrUpdate(form: Lang): Observable<BaseResponse> {
    if (this.lang) {
      return this.langsService.updateLang(form, this.lang.id)
        .pipe(
          tap(result => this.save.emit(null))
        );
    } else {
      return this.langsService.addLang(form)
        .pipe(
          tap(result => this.save.emit(result.id))
        );
    }
  }

}
