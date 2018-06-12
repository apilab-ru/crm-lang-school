import { Component, OnInit } from '@angular/core';
import { GroupData } from '../../api';
import { GroupsService } from '../groups.service';
import { tap } from 'rxjs/internal/operators';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class GroupsListComponent implements OnInit {

  loading = false;

  groups: GroupData[] = [];

  constructor(private groupsService: GroupsService) {
  }

  ngOnInit(): void {
    this.reload();
  }

  get listFromFilter(): GroupData[] {
    return this.groups;
  }

  reload(): void {
    this.groupsService
      .getListData()
      .pipe(tap(list => console.log('groups', list)))
      .subscribe(list => this.groups = list);
  }

  onClick(event): void {}
}
