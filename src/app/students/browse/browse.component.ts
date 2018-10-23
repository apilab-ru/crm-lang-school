import { Component, OnInit } from '@angular/core';
import { StudentBrowseService } from './student-browse.service';
import { ActivatedRoute, Router } from '@angular/router';
import { SpinnerService } from '../../core/spinner.service';
import { ManagedComponent } from '../../shared/managed-component';
import { StudentData } from '../../api';

export const LOYALTY_COLORS = {
  0: '#E57373',
  1: '#F06292',
  2: '#BA68C8',
  3: '#9575CD',
  4: '#7986CB',
  5: '#FF9800',
  6: '#F0F4C3',
  7: '#DCE775',
  8: '#64FFDA',
  9: '#AED581',
  10: '#2E7D32'
};

@Component({
  templateUrl: './browse.component.html',
  styleUrls: ['./browse.component.scss'],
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

  get loyaltyColor(): string {
    return this.student && LOYALTY_COLORS[this.student.loyalty];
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
