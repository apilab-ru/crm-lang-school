import { Component, EventEmitter, Input, OnInit, Output, ViewChild } from '@angular/core';
import { CourseData, StudentCourse } from '../../../../../api';
import { CoursesService } from '../../../../core/services/courses.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ModalComponent } from '../../../../shared/modal/modal.component';
import { SpinnerService } from '../../../../core/spinner.service';
import { StudentService } from '../../../../core/services/student.service';
import { NoticeService } from '../../../../shared/notice.service';

@Component({
  selector: 'app-student-course-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class StudentCourseEditComponent implements OnInit {

  courses: CourseData[];

  form: FormGroup;

  @Input() studentCourses: StudentCourse[];

  @Input() studentId: number;

  @ViewChild(ModalComponent) modal: ModalComponent;

  @Output() studentCourseAdd = new EventEmitter<StudentCourse>();

  constructor(
    private courseService: CoursesService,
    private fb: FormBuilder,
    private spinner: SpinnerService,
    private studentService: StudentService,
    private noticeService: NoticeService,
  ) {
    this.initForm();
  }

  get availableCourses(): CourseData[] {
    return this.courses && this.studentCourses
      && this.courses.filter(course => !this.studentCourses.find(sc => sc.course_id === course.id));
  }

  ngOnInit(): void {
    this.courseService
      .getListData()
      .subscribe(list => this.courses = list);
  }

  initForm(): void {
    this.form = this.fb.group({
      course: null
    });
  }

  open(): void {
    this.modal.open();
    this.form.reset();
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    const value = this.form.getRawValue();
    this.spinner.show();
    this.studentService
      .addCourse(this.studentId, value.course)
      .subscribe(() => {
        this.noticeService.complete('Курс добавлен');
        this.studentCourseAdd.emit({
          student_id: this.studentId,
          course_id: value.course
        });
        this.close();
      })
      .add(() => this.spinner.hide());
  }

}
