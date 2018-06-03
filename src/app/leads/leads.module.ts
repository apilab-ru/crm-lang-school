import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LeadsListComponent } from './list/list.component';
import { LeadsRoutingModule } from './leads-routing.module';

@NgModule({
  imports: [
    CommonModule,
    LeadsRoutingModule
  ],
  declarations: [LeadsListComponent]
})
export class LeadsModule { }
