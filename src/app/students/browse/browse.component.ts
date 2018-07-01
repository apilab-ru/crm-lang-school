import { Component, OnInit } from '@angular/core';
import { StudentBrowseService } from './student-browse.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SpinnerService } from '../../core/spinner.service';
import { ManagedComponent } from '../../shared/managed-component';
import { StudentData } from '../../api';

@Component({
  templateUrl: './browse.component.html',
  styleUrls: ['./browse.component.css'],
  providers: [
    StudentBrowseService
  ]
})
export class StudentsBrowseComponent extends ManagedComponent implements OnInit {

  student: StudentData;

  constructor(private studentBrowseService: StudentBrowseService,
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
    this.studentBrowseService
      .loadStudent(id)
      .subscribe(student => {
        this.spinner.hide();
        this.student = student;
      }, er => {
        this.spinner.hide();
      });
  }

}
