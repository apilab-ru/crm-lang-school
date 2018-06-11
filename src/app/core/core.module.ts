import { NgModule } from '@angular/core';
import { CommonModule } from '@angular/common';
import { CookieService } from 'ngx-cookie-service';
import { HTTP_INTERCEPTORS } from '@angular/common/http';
import { ApiInterceptor } from './api.interceptor';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { DateService } from './date.service';
import { SourcesService } from './services/sources.service';
import { UsersService } from '../users/users.service';

@NgModule({
  imports: [
    CommonModule,
    BrowserAnimationsModule
  ],
  declarations: [],
  providers: [
    CookieService,
    DateService,
    UsersService,
    SourcesService,
    {
      provide: HTTP_INTERCEPTORS,
      useClass: ApiInterceptor,
      multi: true
    }
  ]
})
export class CoreModule {
}
