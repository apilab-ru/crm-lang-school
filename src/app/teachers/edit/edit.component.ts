import {Component, EventEmitter, OnInit, Output, ViewChild} from '@angular/core';
import {FormBuilder, FormGroup} from '@angular/forms';
import {BaseResponse, Student, Teacher} from '../../api';
import {EventSave} from '../../students/edit/edit.component';
import {ModalComponent} from '../../shared/modal/modal.component';
import {assignDataToForm} from '../../shared/forms/form-utils';
import {take, tap} from 'rxjs/internal/operators';
import {Observable} from 'rxjs';
import {TeachersService} from '../teachers.service';
import {observableToBeFn} from 'rxjs/internal/testing/TestScheduler';
import {NoticeService} from '../../shared/notice.service';
import {CrmHttpService} from '../../core/crm-http.service';

@Component({
    selector: 'app-teachers-edit',
    templateUrl: './edit.component.html',
    styleUrls: ['./edit.component.css']
})
export class TeachersEditComponent implements OnInit {

    form: FormGroup;

    teacher: Teacher = null;

    @Output() save = new EventEmitter<EventSave>();

    @ViewChild(ModalComponent) modal: ModalComponent;

    constructor(private fb: FormBuilder,
                private teachersService: TeachersService,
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

    init(teacher?: Teacher): void {
        if (teacher) {
            this.teacher = teacher;
            assignDataToForm(teacher, this.form);
        } else {
            this.teacher = null;
        }
    }

    open(teacher?: Teacher): void {
        this.modal.open();
        this.form.reset();
        this.init(teacher);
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
                this.noticeService.error(error);
            });
    }

    addOrUpdate(form: Teacher): Observable<BaseResponse> {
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
