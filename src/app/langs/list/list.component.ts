import { Component, OnInit, ViewChild } from '@angular/core';
import { Lang, StudentData } from '../../api';
import { LangsService } from '../langs.service';
import { LangsEditComponent } from '../edit/edit.component';
import { filterByString } from '../../shared/utils/filters-utils';
import { ConfirmService } from '../../core/services/confirm.service';
import { mergeMap } from 'rxjs/internal/operators';

interface TableEvent {
  row: Lang;
  type: string;
}

@Component({
  selector: 'app-langs-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class LangsListComponent implements OnInit {

  loading = false;

  list: Lang[] = [];

  name: string;

  @ViewChild(LangsEditComponent) langsEdit: LangsEditComponent;

  constructor(private langsService: LangsService,
              private confirmService: ConfirmService) {
  }

  get listFromFilter(): Lang[] {
    return this.list
      .filter(this.filterByName.bind(this));
  }

  ngOnInit(): void {
    this.reload();
  }

  filterByName(item: StudentData): boolean {
    if (!this.name) {
      return true;
    }
    return filterByString(item.name, this.name);
  }

  reload(): void {
    this.loading = true;
    this.langsService
      .getList()
      .subscribe(list => {
        this.list = list;
        this.loading = false;
      }, () => {
        this.loading = false;
      });
  }

  onClick(event: TableEvent): void {
  }

  add(): void {
    this.langsEdit.open();
  }

  edit(id: number): void {
    this.langsEdit.open(this.list.find(it => it.id === id));
  }

  onSave(): void {
    this.reload();
  }

  delete(id: number): void {
    this.confirmService
      .confirm('Удалить язык?')
      .pipe(mergeMap(() => this.langsService.delete(id)))
      .subscribe(() => this.reload());
  }
}
