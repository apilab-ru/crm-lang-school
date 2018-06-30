import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { TeachersRoutingModule } from './teachers-routing.module';
import { TeachersListComponent } from './list/list.component';
import { NgxDatatableModule } from '@swimlane/ngx-datatable';
import { SharedModule } from '../shared/shared.module';
import { TeachersEditComponent } from './edit/edit.component';
import { TeacherGroupsComponent } from './browse/groups/groups.component';
import { TeacherScheduleComponent } from './browse/schedule/schedule.component';
import { TeacherLessonsComponent } from './browse/lessons/lessons.component';
import { TeacherBrowseComponent } from './browse/browse.component';
import { CalendarModule } from 'angular-calendar';

@NgModule({
  imports: [
    CommonModule,
    TeachersRoutingModule,
    NgxDatatableModule,
    SharedModule,
    CalendarModule.forRoot(),
  ],
  declarations: [
    TeachersListComponent,
    TeachersEditComponent,
    TeacherGroupsComponent,
    TeacherScheduleComponent,
    TeacherLessonsComponent,
    TeacherBrowseComponent,
  ]
})
export class TeachersModule {
}
