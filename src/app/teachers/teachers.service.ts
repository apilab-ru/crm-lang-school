import {Injectable} from '@angular/core';
import {BaseResponse, Teacher} from '../api';
import {Observable, of} from 'rxjs/index';
import {tap} from 'rxjs/internal/operators';
import {CrmHttpService} from '../core/crm-http.service';

@Injectable({
    providedIn: 'root'
})
export class TeachersService {

    list: Teacher[] = null;

    constructor(private http: CrmHttpService) {
    }

    getFullList(): Observable<Teacher[]> {
        if (this.list) {
            return of(this.list);
        } else {
            return this.getList();
        }
    }

    getList(): Observable<Teacher[]> {
        return this.http.get<Teacher[]>('teachers')
            .pipe(
                tap(list => this.list = list)
            );
    }

    updateTeacher(form: Teacher, id: number): Observable<BaseResponse> {
        return this.http.patch<BaseResponse>(`teachers/${id}`, form);
    }

    addTeacher(form: Teacher): Observable<BaseResponse> {
        return this.http.post<BaseResponse>(`teachers`, form);
    }

    delete(id: number): Observable<BaseResponse> {
        return this.http.delete<BaseResponse>(`teachers/${id}`);
    }
}
