import { Component, OnInit } from '@angular/core';
import { GroupData } from '../../../api/index';
import { GroupsService } from '../../groups/groups.service';
import { CorporateBrowseService } from '../browse.service';
import { ManagedComponent } from '../../shared/managed-component';
import { mergeMap, takeUntil } from 'rxjs/operators';
import { Router } from '@angular/router';

@Component({
  selector: 'app-groups',
  templateUrl: './groups.component.html',
  styleUrls: ['./groups.component.scss']
})
export class CorporateGroupsComponent extends ManagedComponent implements OnInit {

  list: GroupData[];

  loading = false;

  constructor(
    private browseService: CorporateBrowseService,
    private groupsService: GroupsService,
    private router: Router,
  ) {
    super();
  }

  ngOnInit(): void {
    this.browseService
      .userChange
      .pipe(takeUntil(this.destroyed))
      .subscribe(userId => this.load(userId));
  }

  get listFromFilter(): GroupData[] {
    return this.list;
  }

  openGroup(group: GroupData): void {
    this.router.navigate(['/groups', group.id, 'statistic']);
  }

  private load(userId: number): void {
    this.loading = true;
    this.groupsService
      .getList({
        corporate_manager : userId
      })
      .pipe(
        mergeMap(list => this.groupsService.getListData(list))
      )
      .subscribe(list => this.list = list)
      .add(() => this.loading = false);
  }

}
