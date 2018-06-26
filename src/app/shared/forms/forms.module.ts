import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppCheckboxComponent } from './checkbox/checkbox.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AppInputComponent } from './input/input.component';
import { ButtonComponent } from './button/button.component';
import { DatepickerComponent } from './datepicker/datepicker.component';
import {
  MatDatepickerModule, MatInputModule, MatNativeDateModule, MatRadioModule,
  MatSlideToggleModule
} from '@angular/material';
import { MatFormFieldModule } from '@angular/material/form-field';
import { TextareaComponent } from './textarea/textarea.component';
import { FaButtonComponent } from './fa-button/fa-button.component';
import { TimeEditComponent } from './time-edit/time-edit.component';
import { TextMaskModule } from 'angular2-text-mask';

@NgModule({
  imports: [
    CommonModule,
    FormsModule,
    ReactiveFormsModule,
    MatInputModule,
    MatFormFieldModule,
    TextMaskModule,
    MatSlideToggleModule,
    MatDatepickerModule,
    MatNativeDateModule,
    MatRadioModule
  ],
  declarations: [
    AppCheckboxComponent,
    AppInputComponent,
    ButtonComponent,
    DatepickerComponent,
    TextareaComponent,
    FaButtonComponent,
    TimeEditComponent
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
    FaButtonComponent,
    TimeEditComponent,
    MatSlideToggleModule,
    MatRadioModule
  ]
})
export class AppFormsModule { }
