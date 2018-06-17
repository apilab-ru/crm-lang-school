import { Injectable } from '@angular/core';
import { BaseResponse, Group, GroupData, Student, StudentData } from '../api';
import { forkJoin, Observable, of } from 'rxjs';
import { CrmHttpService } from '../core/crm-http.service';
import { map, take } from 'rxjs/operators';
import { SourcesService } from '../core/services/sources.service';
import { LangsService } from '../langs/langs.service';
import { LevelsService } from '../core/services/levels.service';
import { CategoriesService } from '../core/services/categories.service';
import { tap } from 'rxjs/internal/operators';

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  list: Student[];

  constructor(private http: CrmHttpService,
              private sourceService: SourcesService,
              private langService: LangsService,
              private levelsService: LevelsService,
              private categoriesService: CategoriesService) {
  }

  getList(): Observable<Student[]> {
    return this.http.get<Student[]>('students')
      .pipe(
        tap(list => this.list = list)
      );
  }

  getFullList(): Observable<Student[]> {
    if (this.list) {
      return of(this.list);
    } else {
      return this.getList();
    }
  }

  getListData(): Observable<StudentData[]> {
    return forkJoin(
      this.getList(),
      this.sourceService.getList(),
      this.langService.getList(),
      this.levelsService.getList(),
      this.categoriesService.getList()
    ).pipe(
      map(data => {
        const [students, sources, langs, levels, categories] = data;

        const list: StudentData[] = [];

        students.forEach((item: Student) => {
          list.push({
            ...item,
            source: sources.find(it => it.id === item.source_id),
            lang: langs.find(it => it.id === item.lang_id),
            level: levels.find(it => it.id === item.level_id),
            category: categories.find(it => it.id === item.category_id)
          });
        });

        return list;
      })
    );
  }

  addStudent(student: Student): Observable<BaseResponse> {
    return this.http.post<BaseResponse>('students', student);
  }

  updateStudent(student: Student, id: number): Observable<BaseResponse> {
    return this.http.patch<BaseResponse>(`students/${id}`, student);
  }

  deleteStudent(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`students/${id}`)
      .pipe(
        take(1)
      );
  }

  loadStudent(id: number): Observable<Student> {
    return this.http.get<Student>(`students/${id}`);
  }

  loadStudentData(id: number): Observable<StudentData> {
    return forkJoin(
      this.loadStudent(id),
      this.sourceService.getList(),
      this.langService.getList(),
      this.levelsService.getList(),
      this.categoriesService.getList()
    ).pipe(
      map(data => {
          const [student, sources, langs, levels, categories] = data;
          return {
            ...student,
            source: sources.find(it => it.id === student.source_id),
            lang: langs.find(it => it.id === student.lang_id),
            level: levels.find(it => it.id === student.level_id),
            category: categories.find(it => it.id === student.category_id)
          };
        }
      )
    );
  }

  loadGroups(id: number): Observable<Group[]> {
    return this.http.get<Group[]>(`students/${id}/groups`);
  }
}
