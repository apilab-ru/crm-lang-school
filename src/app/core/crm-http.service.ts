import { Inject, Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs/index';

@Injectable({
  providedIn: 'root'
})
export class CrmHttpService {

  constructor(private httpClient: HttpClient,
              @Inject('API') private api: string) {
  }

  delete<T>(url: string): Observable<T> {
    const refinedUrl = this.refineOpenUrl(url);
    return this.wrapRequest(
      this.httpClient.post<T>(refinedUrl + '/delete', null)
    );
  }

  get<T>(url: string,
         params?: { [param: string]: string | string[]; }): Observable<T> {
    const refinedUrl = this.refineOpenUrl(url);

    const result = !params
      ? this.httpClient.get<T>(refinedUrl)
      : this.httpClient.get<T>(refinedUrl, { params: params });

    return this.wrapRequest(result);
  }

  patch<T>(url: string,
           body?: object): Observable<T> {
    const refinedUrl = this.refineOpenUrl(url);
    return this.wrapRequest(
      this.httpClient.post<T>(refinedUrl + '/update', JSON.stringify(body))
    );
  }

  post<T>(url: string,
          body?: object): Observable<T> {
    const refinedUrl = this.refineOpenUrl(url);
    return this.wrapRequest(
      this.httpClient.post<T>(refinedUrl, JSON.stringify(body))
    );
  }

  put<T>(url: string,
         body?: object): Observable<T> {
    const refinedUrl = this.refineOpenUrl(url);
    return this.wrapRequest(
      this.httpClient.put<T>(refinedUrl, JSON.stringify(body))
    );
  }

  private wrapRequest<T>(result: Observable<T>): Observable<T> {
    return result;
  }

  private refineOpenUrl(url: string): string {
    return this.api + url;
  }
}
