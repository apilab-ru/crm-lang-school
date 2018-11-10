import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CoursesListComponent } from './list/list.component';
import { CoursesRoutingModule } from './courses-routing.module';
import { SharedModule } from '../shared/shared.module';
import { CoursesEditComponent } from './edit/edit.component';
import { CoursesBrowseComponent } from './browse/browse.component';
import { CoursesBrowseLinksComponent } from './browse/links/links.component';
import { CoursesBrowseFilesComponent } from './browse/files/files.component';

@NgModule({
  imports: [
    CommonModule,
    CoursesRoutingModule,
    SharedModule
  ],
  declarations: [
    CoursesListComponent,
    CoursesEditComponent,
    CoursesBrowseComponent,
    CoursesBrowseLinksComponent,
    CoursesBrowseFilesComponent
  ]
})
export class CoursesModule {
}
