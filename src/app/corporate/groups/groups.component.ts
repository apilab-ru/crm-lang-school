import { Component, OnInit } from '@angular/core';
import { GroupData } from '../../../api/index';
import { GroupsService } from '../../core/services/groups.service';
import { CorporateBrowseService } from '../browse.service';
import { ManagedComponent } from '../../shared/managed-component';
import { mergeMap, takeUntil } from 'rxjs/operators';
import { Router } from '@angular/router';
import { LayoutService } from '../../core/services/layout.service';

@Component({
  selector: 'app-groups',
  templateUrl: './groups.component.html',
  styleUrls: ['./groups.component.scss']
})
export class CorporateGroupsComponent extends ManagedComponent implements OnInit {

  list: GroupData[];

  loading = false;

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  constructor(
    private browseService: CorporateBrowseService,
    private groupsService: GroupsService,
    private router: Router,
    private layoutService: LayoutService,
  ) {
    super();
  }

  ngOnInit(): void {
    this.browseService
      .userChange
      .pipe(takeUntil(this.destroyed))
      .subscribe(userId => this.load(userId));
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
