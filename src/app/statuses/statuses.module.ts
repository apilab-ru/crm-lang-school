import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StatusListComponent } from './status-list/status-list.component';
import { StatusesRoutingModule } from './statuses-routing.module';
import { SharedModule } from '../shared/shared.module';
import { StatusEditComponent } from './status-edit/status-edit.component';

@NgModule({
  declarations: [
    StatusListComponent,
    StatusEditComponent
  ],
  imports: [
    CommonModule,
    StatusesRoutingModule,
    SharedModule,
  ]
})
export class StatusesModule {
}
