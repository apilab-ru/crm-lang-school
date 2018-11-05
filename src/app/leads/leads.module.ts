import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { LeadsListComponent } from './list/list.component';
import { LeadsRoutingModule } from './leads-routing.module';
import { SharedModule } from '../shared/shared.module';
import { LeadsEditComponent } from './edit/edit.component';
import { StudentEditModule } from '../students/edit/edit.module';

@NgModule({
  imports: [
    CommonModule,
    LeadsRoutingModule,
    SharedModule,
    StudentEditModule,
  ],
  declarations: [LeadsListComponent, LeadsEditComponent]
})
export class LeadsModule {
}
