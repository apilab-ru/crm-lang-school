import { Component, OnInit } from '@angular/core';
import { GroupBrowseService } from '../group-browse.service';
import { GroupData, GroupStudentDataStatistic } from '../../../../api';
import { SpinnerService } from '../../../core/spinner.service';
import { Router } from '@angular/router';
import { sortByName } from '../../../shared/sort.utils';

@Component({
  selector: 'app-statistic',
  templateUrl: './statistic.component.html',
  styleUrls: ['./statistic.component.scss']
})
export class GroupStatisticComponent implements OnInit {

  group: GroupData;

  list: GroupStudentDataStatistic[] = [];

  loading = false;

  readonly sortByName = sortByName;

  constructor(
    private browseService: GroupBrowseService,
    private spinner: SpinnerService,
    private router: Router
  ) {
  }

  get listFromFilter(): GroupStudentDataStatistic[] {
    return this.list;
  }

  ngOnInit(): void {
    this.spinner.show();
    this.browseService
      .getGroup()
      .subscribe(group => {
        this.group = group;
        this.spinner.hide();
        this.refresh();
      });
  }

  refresh(): void {
    this.loading = true;
    this.browseService
      .getStudentsDataStatistics(this.group.id)
      .subscribe(list => {
        this.list = list;
        this.loading = false;
      });
  }

  openStudent(item: GroupStudentDataStatistic): void {
    this.router.navigate(['/students', item.student_id]);
  }

}
