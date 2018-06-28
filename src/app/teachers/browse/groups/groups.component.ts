import { Component, OnInit } from '@angular/core';
import { TeacherBrowseService } from '../../teacher-browse.service';
import { GroupDetailData, TeacherDetail } from '../../../api';
import { ManagedComponent } from '../../../shared/managed-component';
import { take, takeUntil } from 'rxjs/internal/operators';
import { SpinnerService } from '../../../core/spinner.service';
import { TeachersService } from '../../teachers.service';
import { Router } from '@angular/router';

interface TableEvent {
  row: GroupDetailData;
  type: string;
}

@Component({
  selector: 'app-groups',
  templateUrl: './groups.component.html',
  styleUrls: ['./groups.component.scss']
})
export class TeacherGroupsComponent extends ManagedComponent implements OnInit {

  teacher: TeacherDetail;

  groups: GroupDetailData[];

  loading = false;

  constructor(private browseService: TeacherBrowseService,
              private teachersService: TeachersService,
              private router: Router) {
    super();
  }

  ngOnInit(): void {
    this.browseService
      .getTeacher()
      .pipe(takeUntil(this.destroyed))
      .subscribe(teacher => {
        this.teacher = teacher;
        this.load();
      });
  }

  load(): void {
    this.loading = true;
    this.teachersService
      .getGroupsDetail(this.teacher.id)
      .pipe(take(1))
      .subscribe(list => this.groups = list)
      .add(() => this.loading = false);
  }

  onClick(event): void {
    if (event.type === 'click') {
      this.router.navigate(['groups', event.row.id]);
    }
  }

}
