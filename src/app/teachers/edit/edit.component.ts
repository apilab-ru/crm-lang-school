import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { Teacher } from '../../api';
import { EventSave } from '../../students/edit/edit.component';
import { ModalComponent } from '../../shared/modal/modal.component';

@Component({
  selector: 'app-teachers-edit',
  templateUrl: './edit.component.html',
  styleUrls: ['./edit.component.css']
})
export class TeachersEditComponent implements OnInit {

  form: FormGroup;

  teacher: Teacher = null;

  @Output() save = new EventEmitter<EventSave>();

  @ViewChild(ModalComponent) modal: ModalComponent;

  constructor(private fb: FormBuilder) {
    this.initForm();
  }

  ngOnInit() {
  }

  initForm(): void {
    this.form = this.fb.group({
      name: ''
    });
  }

  open(): void {
    this.modal.open();
  }

  close(): void {
    this.modal.close();
  }

}
