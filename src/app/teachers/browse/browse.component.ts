import { Component, OnInit } from '@angular/core';
import { ManagedComponent } from '../../shared/managed-component';
import { TeacherBrowseService } from '../teacher-browse.service';
import { SpinnerService } from '../../core/spinner.service';
import { ActivatedRoute, Router } from '@angular/router';
import { TeacherDetail } from '../../../api';

@Component({
  templateUrl: './browse.component.html',
  styleUrls: ['./browse.component.css'],
  providers: [
    TeacherBrowseService
  ]
})
export class TeacherBrowseComponent extends ManagedComponent implements OnInit {

  teacher: TeacherDetail;

  constructor(private teacherBrowseService: TeacherBrowseService,
              private spinner: SpinnerService,
              private router: Router,
              private route: ActivatedRoute) {
    super();
  }

  ngOnInit(): void {
    this.load(+this.route.snapshot.paramMap.get('id'));
  }

  load(id: number): void {
    this.spinner.show();
    this.teacherBrowseService
      .loadTeacher(id)
      .subscribe(teacher => {
        this.spinner.hide();
        this.teacher = teacher;
      }, er => {
        this.spinner.hide();
      });
  }

}
