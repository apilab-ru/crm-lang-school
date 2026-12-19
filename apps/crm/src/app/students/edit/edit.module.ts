import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StudentsEditComponent } from './edit.component';
import { SharedModule } from '../../shared/shared.module';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatSliderModule } from '@angular/material';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    MatSliderModule,
    ReactiveFormsModule,
    SharedModule,
  ],
  declarations: [
    StudentsEditComponent
  ],
  exports: [
    StudentsEditComponent
  ]
})
export class StudentEditModule { }
