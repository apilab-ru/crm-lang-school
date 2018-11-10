import { Component, OnInit } from '@angular/core';
import { BaseResponse, CourseData, Link } from '../../../api';
import { CoursesBrowseService } from '../../browse.service';
import { CoursesService } from '../../courses.service';
import { SpinnerService } from '../../../core/spinner.service';
import { Observable } from 'rxjs';
import { map } from 'rxjs/internal/operators';
import { NoticeService } from '../../../shared/notice.service';

@Component({
  selector: 'app-links',
  templateUrl: './links.component.html',
  styleUrls: ['./links.component.scss']
})
export class CoursesBrowseLinksComponent implements OnInit {

  course: CourseData;

  links: Link[] = [];

  constructor(
    private courseBrowseService: CoursesBrowseService,
    private coursesService: CoursesService,
    private spinner: SpinnerService,
    private notice: NoticeService,
  ) {
  }

  ngOnInit(): void {
    this.courseBrowseService
      .getCourse()
      .subscribe(course => {
        this.course = course;
        this.init();
      });

  }

  addLink(): void {
    this.links.push({
      id: null,
      name: '',
      link: ''
    });
  }

  removeLink(index: number): void {
    this.links.splice(index, 1);
  }

  saveLinks(): void {
    const id = this.course.id;
    this.spinner.show();
    this.coursesService.saveLinksForCourse(id, this.links)
      .subscribe(() => this.notice.complete('Ссылки сохранены'))
      .add(() => this.spinner.hide());
  }

  private init(): void {
    this.spinner.show();
    this.coursesService
      .loadLinksForCourse(this.course.id)
      .subscribe(list => this.links = list)
      .add(() => this.spinner.hide());
  }

}
