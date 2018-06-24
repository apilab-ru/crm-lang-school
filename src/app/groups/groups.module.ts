import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GroupsRoutingModule } from './groups-routing.module';
import { GroupsListComponent } from './list/list.component';
import { SharedModule } from '../shared/shared.module';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { GroupsEditComponent } from './edit/edit.component';
import { GroupBrowseComponent } from './browse/browse.component';
import { GroupStudentsComponent } from './browse/students/students.component';
import { GroupScheduleComponent } from './browse/schedule/schedule.component';
import { GroupAttendanceComponent } from './browse/attendance/attendance.component';
import { CalendarModule } from 'angular-calendar';
import { ScheduleEditLessonComponent } from './browse/schedule/edit-lesson/edit-lesson.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { MatDatepickerModule, MatNativeDateModule } from '@angular/material';

@NgModule({
  imports: [
    CommonModule,
    GroupsRoutingModule,
    NgxDatatableModule,
    SharedModule,
    FormsModule,
    ReactiveFormsModule,
    CalendarModule.forRoot(),
    /*MatDatepickerModule,
    MatNativeDateModule*/
  ],
  declarations: [
    GroupsListComponent,
    GroupsEditComponent,
    GroupBrowseComponent,
    GroupStudentsComponent,
    GroupScheduleComponent,
    GroupAttendanceComponent,
    ScheduleEditLessonComponent
  ]
})
export class GroupsModule {
}
