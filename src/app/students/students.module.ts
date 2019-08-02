import { AddTransactionComponent } from './browse/transactions/add-transaction/add-transaction.component';
import { CommonModule } from '@angular/common';
import { MatSliderModule } from '@angular/material';
import { NgModule } from '@angular/core';
import { SharedModule } from '../shared/shared.module';
import { StudentAttendanceComponent } from './browse/attendance/attendance.component';
import { StudentCourseEditComponent } from './browse/courses/edit/edit.component';
import { StudentCoursesComponent } from './browse/courses/courses.component';
import { StudentGroupCardComponent } from './browse/groups/card/card.component';
import { StudentGroupsComponent } from './browse/groups/groups.component';
import { StudentsBrowseComponent } from './browse/browse.component';
import { StudentsListComponent } from './list/list.component';
import { StudentsRoutingModule } from './students-routing.module';
import { StudentTransactionsComponent } from './browse/transactions/transactions.component';
import { StudentEditModule } from './edit/edit.module';
import { StudentBrowseManualsComponent } from './browse/manuals/manuals.component';
import { StudentContractComponent } from './browse/groups/contract/contract.component';
import { DeliveryEditModule } from '../delivery/delivery-edit/delivery-edit.module';

@NgModule({
  imports: [
    CommonModule,
    MatSliderModule,
    SharedModule,
    StudentEditModule,
    StudentsRoutingModule,
    DeliveryEditModule,
  ],
  declarations: [
    AddTransactionComponent,
    StudentAttendanceComponent,
    StudentBrowseManualsComponent,
    StudentContractComponent,
    StudentCourseEditComponent,
    StudentCoursesComponent,
    StudentGroupCardComponent,
    StudentGroupsComponent,
    StudentsBrowseComponent,
    StudentsListComponent,
    StudentTransactionsComponent,
  ]
})
export class StudentsModule {
}
