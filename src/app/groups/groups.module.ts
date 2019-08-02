import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GroupsRoutingModule } from './groups-routing.module';
import { GroupsListComponent } from './list/list.component';
import { SharedModule } from '../shared/shared.module';
import { GroupsEditComponent } from './edit/edit.component';
import { GroupBrowseComponent } from './browse/browse.component';
import { GroupStudentsComponent } from './browse/students/students.component';
import { GroupScheduleComponent } from './browse/schedule/schedule.component';
import { GroupAttendanceComponent } from './browse/attendance/attendance.component';
import { CalendarModule } from 'angular-calendar';
import { ScheduleEditLessonComponent } from './browse/schedule/edit-lesson/edit-lesson.component';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { GroupStatisticComponent } from './browse/statistic/statistic.component';
import { ItemComponent } from './browse/attendance/item/item.component';
import { MatAutocompleteModule, MatInputModule } from '@angular/material';

@NgModule({
  imports: [
    CommonModule,
    GroupsRoutingModule,
    SharedModule,
    FormsModule,
    ReactiveFormsModule,
    MatAutocompleteModule,
    MatInputModule,
    CalendarModule.forRoot(),
  ],
  declarations: [
    GroupsListComponent,
    GroupsEditComponent,
    GroupBrowseComponent,
    GroupStudentsComponent,
    GroupScheduleComponent,
    GroupAttendanceComponent,
    ScheduleEditLessonComponent,
    GroupStatisticComponent,
    ItemComponent
  ]
})
export class GroupsModule {
}
