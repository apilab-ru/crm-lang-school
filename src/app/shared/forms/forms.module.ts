import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppCheckboxComponent } from './checkbox/checkbox.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AppInputComponent } from './input/input.component';
import { ButtonComponent } from './button/button.component';
import { DatepickerComponent } from './datepicker/datepicker.component';
import { MatInputModule } from '@angular/material';
import { MatFormFieldModule } from '@angular/material/form-field';
import { TextareaComponent } from './textarea/textarea.component';
import { FaButtonComponent } from './fa-button/fa-button.component';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatInputModule,
    MatFormFieldModule
  ],
  declarations: [
    AppCheckboxComponent,
    AppInputComponent,
    ButtonComponent,
    DatepickerComponent,
    TextareaComponent,
    FaButtonComponent
  ],
  exports: [
    AppCheckboxComponent,
    AppInputComponent,
    ButtonComponent,
    FormsModule,
    ReactiveFormsModule,
    DatepickerComponent,
    MatFormFieldModule,
    TextareaComponent,
    FaButtonComponent
  ]
})
export class AppFormsModule { }
