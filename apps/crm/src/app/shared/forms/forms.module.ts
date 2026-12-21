import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppCheckboxComponent } from './checkbox/checkbox.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { AppInputComponent } from './input/input.component';
import { ButtonComponent } from './button/button.component';
import { DatepickerComponent } from './datepicker/datepicker.component';
import {
  MatDatepickerModule,
  MatInputModule,
  MatNativeDateModule,
  MatRadioModule,
  MatSlideToggleModule
} from '@angular/material';
import { MatFormFieldModule } from '@angular/material/form-field';
import { TextareaComponent } from './textarea/textarea.component';
import { FaButtonComponent } from './fa-button/fa-button.component';
import { TimeEditComponent } from './time-edit/time-edit.component';
import { TextMaskModule } from 'angular2-text-mask';
import { ColorPickerComponent } from './color-picker/color-picker.component';
import { ColorPickerModule } from 'ngx-color-picker';
import { LinksComponent } from './links/links.component';

@NgModule({
  imports: [
    CommonModule,
    ColorPickerModule,
    FormsModule,
    MatDatepickerModule,
    MatFormFieldModule,
    MatInputModule,
    MatNativeDateModule,
    MatRadioModule,
    MatSlideToggleModule,
    ReactiveFormsModule,
    TextMaskModule
  ],
  declarations: [
    AppCheckboxComponent,
    AppInputComponent,
    ButtonComponent,
    ColorPickerComponent,
    DatepickerComponent,
    FaButtonComponent,
    LinksComponent,
    TextareaComponent,
    TimeEditComponent
  ],
  exports: [
    AppCheckboxComponent,
    AppInputComponent,
    ButtonComponent,
    ColorPickerComponent,
    DatepickerComponent,
    FaButtonComponent,
    FormsModule,
    LinksComponent,
    MatFormFieldModule,
    MatRadioModule,
    MatSlideToggleModule,
    ReactiveFormsModule,
    TextareaComponent,
    TimeEditComponent
  ]
})
export class AppFormsModule {}
