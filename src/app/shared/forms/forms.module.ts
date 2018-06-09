import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppCheckboxComponent } from './checkbox/checkbox.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AppInputComponent } from './input/input.component';
import { ButtonComponent } from './button/button.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
  ],
  declarations: [
    AppCheckboxComponent,
    AppInputComponent,
    ButtonComponent
  ],
  exports: [
    AppCheckboxComponent,
    AppInputComponent,
    ButtonComponent,
    FormsModule,
    ReactiveFormsModule,
  ]
})
export class AppFormsModule { }
