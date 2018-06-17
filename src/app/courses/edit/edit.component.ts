import {Component, EventEmitter, OnInit, Output, ViewChild} from '@angular/core';
import {ModalComponent} from '../../shared/modal/modal.component';
import {assignDataToForm} from '../../shared/forms/form-utils';
import {FormBuilder, FormGroup} from '@angular/forms';
import {BaseResponse, Course} from '../../api';
import {take, tap} from 'rxjs/internal/operators';
import {CoursesService} from '../../courses/courses.service';
import {Observable} from 'rxjs';
import {NoticeService} from '../../shared/notice.service';
import {EventSave} from '../../students/edit/edit.component';

@Component({
    selector: 'app-courses-edit',
    templateUrl: './edit.component.html',
    styleUrls: ['./edit.component.css']
})
export class CoursesEditComponent implements OnInit {

    form: FormGroup;

    course: Course = null;

    @Output() save = new EventEmitter<EventSave>();

    @ViewChild(ModalComponent) modal: ModalComponent;

    constructor(private fb: FormBuilder,
                private coursesService: CoursesService,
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
            .pipe(take(1))
            .subscribe(result => {
                this.close();
            }, error => {
                this.noticeService.error(error);
            });
    }

    addOrUpdate(form: Course): Observable<BaseResponse> {
        if (this.course) {
            return this.coursesService.updateTeacher(form, this.course.id)
                .pipe(
                    tap(result => this.save.emit(null)),
                    tap(() => this.noticeService.complete('Педагог сохранён'))
                );
        } else {
            return this.coursesService.addTeacher(form)
                .pipe(
                    tap(result => this.save.emit(result.id)),
                    tap(() => this.noticeService.complete('Педагог добавлен'))
                );
        }
    }

}

