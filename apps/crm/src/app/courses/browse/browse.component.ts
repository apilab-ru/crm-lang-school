import { Component, OnInit } from '@angular/core';
import { CoursesBrowseService } from '../browse.service';
import { ActivatedRoute } from '@angular/router';
import { SpinnerService } from '../../core/spinner.service';
import { CourseData } from '../../../api';

@Component({
  selector: 'app-browse',
  templateUrl: './browse.component.html',
  providers: [
    CoursesBrowseService
  ]
})
export class CoursesBrowseComponent implements OnInit {

  course: CourseData;

  constructor(
    private route: ActivatedRoute,
    private coursesBrowseService: CoursesBrowseService,
    private spinner: SpinnerService,
  ) { }

  ngOnInit(): void {
    this.load(+this.route.snapshot.paramMap.get('id'));
  }

  load(id: number): void {
    this.spinner.show();
    this.coursesBrowseService
      .loadCourse(id)
      .subscribe(course => this.course = course)
      .add(() => this.spinner.hide());
  }

}
