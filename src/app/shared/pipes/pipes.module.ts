import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AppDatePipe } from './app-date.pipe';
import { TimePipe } from './time.pipe';

@NgModule({
  imports: [
    CommonModule
  ],
  declarations: [
    AppDatePipe,
    TimePipe
  ],
  exports: [
    AppDatePipe,
    TimePipe
  ]
})
export class PipesModule { }
