import { Component, OnInit, ViewChild } from '@angular/core';
import { StudentCourseData, StudentData } from '../../../../api';
import { StudentService } from '../../../core/services/student.service';
import { SpinnerService } from '../../../core/spinner.service';
import { mergeMap, takeUntil, tap } from 'rxjs/internal/operators';
import { StudentBrowseService } from '../student-browse.service';
import { ManagedComponent } from '../../../shared/managed-component';
import { StudentCourseEditComponent } from './edit/edit.component';
import { NoticeService } from '../../../shared/notice.service';

@Component({
  selector: 'app-courses',
  templateUrl: './courses.component.html',
  styleUrls: ['./courses.component.scss']
})
export class StudentCoursesComponent extends ManagedComponent implements OnInit {

  list: StudentCourseData[];

  student: StudentData;

  @ViewChild(StudentCourseEditComponent) studentCourse: StudentCourseEditComponent;

  constructor(
    private studentService: StudentService,
    private studentBrowseService: StudentBrowseService,
    private spinner: SpinnerService,
    private noticeService: NoticeService
  ) {
    super();
  }

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.spinner.show();
    this.studentBrowseService
      .getStudent()
      .pipe(
        takeUntil(this.destroyed),
        tap(student => this.student = student),
        mergeMap(student => this.studentService.getCourses(student.id))
      )
      .subscribe(list => {
        this.spinner.hide();
        this.list = list;
      });
  }

  addCourse(): void {
    this.studentCourse.open();
  }

  onStudentCourseAdd(): void {
    this.loadData();
  }

  deleteCourse(courseId: number): void {
    this.spinner.show();
    this.studentService
      .deleteCourse(this.student.id, courseId)
      .subscribe(() => {
        this.noticeService.complete('Курс удалён');
        this.loadData();
      })
      .add(() => this.spinner.hide());
  }

}
