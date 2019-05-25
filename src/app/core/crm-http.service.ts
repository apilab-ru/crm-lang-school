import { Inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs/index';
import { tap } from 'rxjs/internal/operators';
import { NoticeService } from '../shared/notice.service';

@Injectable({
  providedIn: 'root'
})
export class CrmHttpService {

  constructor(
    private httpClient: HttpClient,
    private notice: NoticeService,
    @Inject('fullRest') private fullRest: string,
    @Inject('API') private api: string,
    @Inject('apiDomen') private apiDomen: string
  ) {
  }

  delete<T>(url: string): Observable<T> {
    const refinedUrl = this.helperLink(url);

    if (this.fullRest) {
      return this.wrapRequest(
        this.httpClient.delete<T>(refinedUrl)
      );
    } else {
      return this.wrapRequest(
        this.httpClient.post<T>(refinedUrl + '/delete', null)
      );
    }
  }

  get<T>(url: string, params?: any): Observable<T> {
    const refinedUrl = this.helperLink(url);

    const result = !params
      ? this.httpClient.get<T>(refinedUrl)
      : this.httpClient.get<T>(refinedUrl, { params: this.paramsToQuery(params) });

    return this.wrapRequest(result);
  }

  paramsToQuery(params: any): HttpParams | {
    [param: string]: string | string[];
  } {
    const res = {};
    for (const key in params) {
      if (params[key]) {
        res[key] = typeof params[key] === 'object' ? JSON.stringify(params[key]) : params[key];
      }
    }
    return res;
  }

  patch<T>(url: string,
           body?: object): Observable<T> {
    const refinedUrl = this.helperLink(url);

    if (this.fullRest) {
      return this.wrapRequest(
        this.httpClient.patch<T>(refinedUrl, JSON.stringify(body))
      );
    } else {
      return this.wrapRequest(
        this.httpClient.post<T>(refinedUrl + '/update', JSON.stringify(body))
      );
    }
  }

  post<T>(url: string,
          body?: object): Observable<T> {
    const refinedUrl = this.helperLink(url);
    return this.wrapRequest(
      this.httpClient.post<T>(refinedUrl, JSON.stringify(body))
    );
  }

  put<T>(url: string,
         body?: object): Observable<T> {
    const refinedUrl = this.helperLink(url);
    return this.wrapRequest(
      this.httpClient.put<T>(refinedUrl, JSON.stringify(body))
    );
  }

  helperLink(url: string, full = false): string {
    return (full && this.apiDomen ? ('//' + this.apiDomen) : '')
      + this.api + url;
  }

  private wrapRequest<T>(result: Observable<T>): Observable<T> {
    return result.pipe(
      tap(null, error => {
        this.notice.error(error);
      })
    );
  }
}
