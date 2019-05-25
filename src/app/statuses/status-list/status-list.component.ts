import { Component, OnInit, ViewChild } from '@angular/core';
import { LeadStatusDto } from '../../../api';
import { LeadsService } from '../../core/services/leads.service';
import { sortByName } from '../../shared/sort.utils';
import { finalize } from 'rxjs/operators';
import { StatusEditComponent } from '../status-edit/status-edit.component';
import { ConfirmService } from '../../core/services/confirm.service';
import { NoticeService } from '../../shared/notice.service';

@Component({
  selector: 'app-status-list',
  templateUrl: './status-list.component.html',
  styleUrls: ['./status-list.component.scss']
})
export class StatusListComponent implements OnInit {

  loading = false;

  readonly sortByName = sortByName;

  private list: LeadStatusDto[];
  @ViewChild(StatusEditComponent) private statusEdit: StatusEditComponent;

  constructor(
    private leadsService: LeadsService,
    private confirmService: ConfirmService,
    private notice: NoticeService,
  ) { }

  ngOnInit() {
    this.leadsService
      .getStatusList()
      .pipe(finalize(() => this.loading = false))
      .subscribe(list => this.list = list);
  }

  add(): void {
    this.statusEdit.open();
  }

  edit(status: LeadStatusDto): void {
    this.statusEdit.open(status);
  }

  refresh(): void {
    this.loading = true;
    this.leadsService
      .refreshStatusList()
      .pipe(finalize(() => this.loading = false))
      .subscribe(list => this.list = list);
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить?', 'Удалить')
      .subscribe(() => {
        this.leadsService.deleteStatus(id).subscribe(() => {
          this.refresh();
          this.notice.complete('Источник удалён');
        });
      });
  }

  get listFromFilter(): LeadStatusDto[] {
    return this.list;
  }
}
