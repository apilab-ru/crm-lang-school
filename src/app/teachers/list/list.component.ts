import { Component, OnInit, ViewChild } from '@angular/core';
import { Teacher, UserRole } from '../../api';
import { TeachersService } from '../teachers.service';
import { wrapListenerWithDirtyLogic } from '@angular/core/src/render3/instructions';
import { TeachersEditComponent } from '../edit/edit.component';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class TeachersListComponent implements OnInit {

  loading = false;

  list: Teacher[] = [];

  @ViewChild(TeachersEditComponent) teachersEdit: TeachersEditComponent;

  constructor(private teachersService: TeachersService) {
  }

  ngOnInit(): void {
    this.teachersService
      .getList()
      .subscribe(list => this.list = list);
  }

  get listFromFilter(): Teacher[] {
    return this.list;
  }

  onClick(event): void {
  }

  add(): void {
    this.teachersEdit.open();
  }

  edit(): void {

  }
}
