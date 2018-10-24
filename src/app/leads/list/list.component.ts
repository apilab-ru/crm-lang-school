import { Component, OnInit, ViewChild } from '@angular/core';
import { DateDto, GroupData, Lead, LeadData } from '../../api';
import { LeadsService, LeadsStatuses } from '../leads.service';
import { LeadsEditComponent } from '../edit/edit.component';
import { filterByString, findById } from '../../shared/utils/filters-utils';
import { NoticeService } from '../../shared/notice.service';
import { ConfirmService } from '../../core/services/confirm.service';
import { mergeMap } from 'rxjs/internal/operators';
import { DateService } from '../../core/date.service';
import { SortFunction } from '../../shared/grid/utils';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class LeadsListComponent implements OnInit {

  loading = false;

  list: LeadData[] = [];

  name: string;

  statuses = LeadsStatuses;

  @ViewChild(LeadsEditComponent) leadsEdit: LeadsEditComponent;

  constructor(
    private confirmService: ConfirmService,
    private noticeService: NoticeService,
    private dateService: DateService,
    private leadsService: LeadsService,
  ) {
  }

  get listFromFilter(): Lead[] {
    return this.list
      .filter(this.filterByName.bind(this));
  }

  get dateCompare(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading = true;
    this.leadsService
      .getListData()
      .subscribe(list => {
        this.list = list;
        this.loading = false;
      }, error => {
        this.loading = false;
        this.noticeService.error(error);
      });
  }

  filterByName(item: GroupData): boolean {
    if (!this.name) {
      return true;
    }
    return filterByString(item.name, this.name);
  }

  onSave(): void {
    this.reload();
  }

  onClick(event): void {
  }

  add(): void {
    this.leadsEdit.open();
  }

  edit(id: number): void {
    this.leadsEdit.open(this.list.find(findById(id)));
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить лида?')
      .pipe(mergeMap(() => this.leadsService.delete(id)))
      .subscribe(
        () => {
          this.noticeService.complete('Удалён');
          this.reload();
        });
  }
}
