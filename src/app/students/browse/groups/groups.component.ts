import { Component, OnInit } from '@angular/core';
import { GroupData, StudentData } from '../../../api';
import { StudentBrowseService } from '../student-browse.service';
import { mergeMap, takeUntil, tap } from 'rxjs/internal/operators';
import { ManagedComponent } from '../../../shared/managed-component';
import { SpinnerService } from '../../../core/spinner.service';
import { findById } from '../../../shared/utils/filters-utils';

export interface GroupDataRate extends GroupData {
  rate?: number;
}

@Component({
  selector: 'app-groups',
  templateUrl: './groups.component.html',
  styleUrls: ['./groups.component.scss']
})
export class StudentGroupsComponent extends ManagedComponent implements OnInit {

  groups: GroupDataRate[] = [];

  student: StudentData;

  constructor(private studentBrowseService: StudentBrowseService,
              private spinner: SpinnerService) {
    super();
  }

  ngOnInit(): void {
    this.spinner.show();
    this.studentBrowseService
      .getStudent()
      .pipe(
        takeUntil(this.destroyed),
        tap(student => this.student = student),
        mergeMap(student => this.studentBrowseService.loadGroups())
      )
      .subscribe(groups => {
        this.groups = groups;
        this.spinner.hide();
      }, () => {
        this.spinner.hide();
      });
  }

  onEventDeleteGroup(id: number): void {
    const index = this.groups.findIndex(findById(id));
    this.groups.splice(index, 1);
  }

}
