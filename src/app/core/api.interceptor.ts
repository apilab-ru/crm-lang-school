import { Observable } from 'rxjs';
import { Injectable } from '@angular/core';
import { HttpEvent, HttpHandler, HttpInterceptor, HttpRequest } from '@angular/common/http';
import { CookieService } from 'ngx-cookie-service';

@Injectable()
export class ApiInterceptor implements HttpInterceptor {

  constructor(private cookieService: CookieService) {
  }

  intercept(req: HttpRequest<any>, next: HttpHandler): Observable<HttpEvent<any>> {
    const auth = this.cookieService.get('auth');
    const type = this.cookieService.get('type');

    const newReq = req.clone({
      url: req.url,
      setHeaders: {
        auth,
        type
      }
    });
    return next.handle(newReq);
  }
}
