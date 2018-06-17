import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { StudentsListComponent } from './list/list.component';
import { StudentsRoutingModule } from './students-routing.module';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { SharedModule } from '../shared/shared.module';
import { StudentsBrowseComponent } from './browse/browse.component';
import { StudentsEditComponent } from './edit/edit.component';
import { StudentAttendanceComponent } from './browse/attendance/attendance.component';
import { StudentBalanceComponent } from './browse/balance/balance.component';
import { StudentGroupsComponent } from './browse/groups/groups.component';
import { MatSliderModule } from '@angular/material';
import { StudentGroupCardComponent } from './browse/groups/card/card.component';

@NgModule({
  imports: [
    CommonModule,
    StudentsRoutingModule,
    NgxDatatableModule,
    SharedModule,
    MatSliderModule
  ],
  declarations: [
    StudentsListComponent,
    StudentsBrowseComponent,
    StudentsEditComponent,
    StudentAttendanceComponent,
    StudentBalanceComponent,
    StudentGroupsComponent,
    StudentGroupCardComponent
  ]
})
export class StudentsModule {
}
