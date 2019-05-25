import { Component, OnInit, ViewChild } from '@angular/core';
import { SourcesService } from '../../core/services/sources.service';
import { Source } from '../../../api';
import { sortByName } from '../../shared/sort.utils';
import { finalize } from 'rxjs/operators';
import { SourceEditComponent } from '../source-edit/source-edit.component';
import { ConfirmService } from '../../core/services/confirm.service';
import { NoticeService } from '../../shared/notice.service';

@Component({
  selector: 'app-source-list',
  templateUrl: './source-list.component.html',
  styleUrls: ['./source-list.component.scss']
})
export class SourceListComponent implements OnInit {

  loading = true;

  readonly sortByName = sortByName;

  private list: Source[];

  @ViewChild(SourceEditComponent) private sourceEdit: SourceEditComponent;

  constructor(
    private sourcesService: SourcesService,
    private confirmService: ConfirmService,
    private notice: NoticeService,
  ) { }

  ngOnInit() {
    this.sourcesService
      .getList()
      .pipe(finalize(() => this.loading = false))
      .subscribe(list => this.list = list);
  }

  get listFromFilter(): Source[] {
    return this.list;
  }

  edit(source: Source): void {
    this.sourceEdit.open(source);
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить?', 'Удалить')
      .subscribe(() => {
        this.sourcesService.delete(id).subscribe(() => {
          this.refresh();
          this.notice.complete('Источник удалён');
        });
      });
  }

  add(): void {
    this.sourceEdit.open();
  }

  refresh(): void {
    this.loading = true;
    this.sourcesService
      .refresh()
      .pipe(finalize(() => this.loading = false))
      .subscribe(list => this.list = list);
  }

}
