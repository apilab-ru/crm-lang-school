import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DeliveryEditComponent } from './delivery-edit.component';
import { SharedModule } from '../../shared/shared.module';

@NgModule({
  declarations: [
    DeliveryEditComponent
  ],
  exports: [
    DeliveryEditComponent
  ],
  imports: [
    CommonModule,
    SharedModule,
  ]
})
export class DeliveryEditModule { }
