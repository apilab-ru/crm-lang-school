import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { DeliveryListComponent } from './list/list.component';
import { DeliveryRoutingModule } from './delivery-routing.module';
import { SharedModule } from '../shared/shared.module';
import { DeliveryEditModule } from './delivery-edit/delivery-edit.module';
import { ReactiveFormsModule } from '@angular/forms';

@NgModule({
  declarations: [
    DeliveryListComponent,
  ],
  imports: [
    CommonModule,
    DeliveryRoutingModule,
    SharedModule,
    DeliveryEditModule,
    ReactiveFormsModule,
  ]
})
export class DeliveryModule { }
