import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CookieService } from 'ngx-cookie-service';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { ApiInterceptor } from './api.interceptor';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { DateService } from './date.service';
import { SourcesService } from './services/sources.service';
import { UsersService } from '../users/users.service';
import { LangsService } from './services/langs.service';
import { CategoriesService } from './services/categories.service';
import { LevelsService } from './services/levels.service';
import { GroupsService } from './services/groups.service';
import { TeachersService } from '../teachers/teachers.service';
import { CoursesService } from './services/courses.service';
import { SidebarService } from '../shared/sidebar/sidebar.service';
import { NoticeService } from '../shared/notice.service';
import { SpinnerService } from './spinner.service';
import { ConfirmService } from './services/confirm.service';
import { MatDialogModule } from '@angular/material';
import { AttendanceService } from './services/attendance.service';
import { HeaderService } from '../shared/breadcrumbs/header.service';
import { RoleGuard } from './role.guard';

@NgModule({
  imports: [
    CommonModule,
    BrowserAnimationsModule,
    MatDialogModule,
  ],
  providers: [
    CookieService,
    DateService,
    UsersService,
    SourcesService,
    CategoriesService,
    LangsService,
    LevelsService,
    GroupsService,
    TeachersService,
    CoursesService,
    SidebarService,
    NoticeService,
    SpinnerService,
    RoleGuard,
    HeaderService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ApiInterceptor,
      multi: true
    },
    ConfirmService,
    AttendanceService
  ],
  exports: [
    MatDialogModule,
  ]
})
export class CoreModule {
}
