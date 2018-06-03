import { Component, OnInit, ViewChild } from '@angular/core';
import { ModalComponent } from '../../shared/modal/modal.component';

@Component({
  selector: 'app-students-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.scss']
})
export class StudentsEditComponent implements OnInit {

  @ViewChild(ModalComponent) modal: ModalComponent;

  constructor() {
  }

  ngOnInit() {
  }

  open(id?: number): void {
    this.modal.open();
  }

}
