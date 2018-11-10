import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { CoursesListComponent } from './list/list.component';
import { RouteData } from '../menu-items';
import { CoursesBrowseComponent } from './browse/browse.component';
import { CoursesBrowseLinksComponent } from './browse/links/links.component';
import { CoursesBrowseFilesComponent } from './browse/files/files.component';

const routes: Routes = [
  {
    path: '',
    component: CoursesListComponent,
    data: new RouteData('Список'),
  },
  {
    path: ':id',
    component: CoursesBrowseComponent,
    data: new RouteData('Курс'),
    children: [
      {
        path: 'links',
        component: CoursesBrowseLinksComponent,
        data: new RouteData('Ссылки'),
      },
      {
        path: 'files',
        component: CoursesBrowseFilesComponent,
        data: new RouteData('Файлы'),
      },
      {
        path: '',
        redirectTo: 'links'
      }
    ]
  },
];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class CoursesRoutingModule {
}
