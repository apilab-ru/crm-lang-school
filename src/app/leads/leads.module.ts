import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LeadsListComponent } from './list/list.component';
import { LeadsRoutingModule } from './leads-routing.module';
import { SharedModule } from '../shared/shared.module';
import { LeadsEditComponent } from './edit/edit.component';

@NgModule({
  imports: [
    CommonModule,
    LeadsRoutingModule,
    SharedModule
  ],
  declarations: [LeadsListComponent, LeadsEditComponent]
})
export class LeadsModule {
}
