import { Component, OnInit, ViewChild } from '@angular/core';
import { Lang } from '../../api';
import { LangsService } from '../langs.service';
import { LangsEditComponent } from '../edit/edit.component';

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

  @ViewChild(LangsEditComponent) langsEdit: LangsEditComponent;

  constructor(private langsService: LangsService) {
  }

  get listFromFilter(): Lang[] {
    return this.list;
  }

  ngOnInit(): void {
    this.reload();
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
    if (confirm('Удалить язык?')) {
      this.langsService.delete(id).subscribe(() => this.reload());
    }
  }
}
