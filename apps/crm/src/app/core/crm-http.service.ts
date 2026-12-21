import { Inject, Injectable } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable, Subject } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { NoticeService } from '../shared/notice.service';
import { fromWire, toWire } from './wire-format';

@Injectable({
  providedIn: 'root'
})
export class CrmHttpService {

  /** Emits when the server answers 401 (session expired / not logged in). */
  readonly unauthorized = new Subject<void>();

  constructor(
    private httpClient: HttpClient,
    private notice: NoticeService,
    @Inject('API') private api: string,
    @Inject('apiDomen') private apiDomen: string
  ) {
  }

  delete<T>(url: string): Observable<T> {
    return this.wrapRequest(
      this.httpClient.delete<T>(this.helperLink(url))
    ).pipe(map(response => fromWire(response)));
  }

  get<T>(url: string,
         params?: { [param: string]: string | string[]; }): Observable<T> {
    return this.wrapRequest(
      this.httpClient.get<T>(this.helperLink(url), params ? { params } : {})
    ).pipe(map(response => fromWire(response)));
  }

  /** GET a non-JSON resource (e.g. a rendered HTML document) as text. */
  getText(url: string): Observable<string> {
    return this.wrapRequest(
      this.httpClient.get(this.helperLink(url), { responseType: 'text' })
    );
  }

  patch<T>(url: string,
           body?: object): Observable<T> {
    return this.wrapRequest(
      this.httpClient.patch<T>(this.helperLink(url), toWire(body))
    ).pipe(map(response => fromWire(response)));
  }

  post<T>(url: string,
          body?: object): Observable<T> {
    return this.wrapRequest(
      this.httpClient.post<T>(this.helperLink(url), toWire(body))
    ).pipe(map(response => fromWire(response)));
  }

  put<T>(url: string,
         body?: object): Observable<T> {
    return this.wrapRequest(
      this.httpClient.put<T>(this.helperLink(url), toWire(body))
    ).pipe(map(response => fromWire(response)));
  }

  helperLink(url: string, full = false): string {
    return (full && this.apiDomen ? ('//' + this.apiDomen) : '')
      + this.api + url;
  }

  private wrapRequest<T>(result: Observable<T>): Observable<T> {
    return result.pipe(
      tap(null, error => {
        if (error instanceof HttpErrorResponse && error.status === 401) {
          this.unauthorized.next();
        }
        this.notice.error(error);
      })
    );
  }
}
