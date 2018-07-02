import { Injectable } from '@angular/core';
import {
  AttendanceStudent,
  AttendanceStudentData,
  BalanceResponse,
  BaseResponse,
  Group,
  Student,
  StudentData,
  TeacherLoyalty,
  Transaction,
  TransactionType
} from '../api';
import { forkJoin, Observable, of } from 'rxjs';
import { CrmHttpService } from '../core/crm-http.service';
import { map, take } from 'rxjs/operators';
import { SourcesService } from '../core/services/sources.service';
import { LangsService } from '../langs/langs.service';
import { LevelsService } from '../core/services/levels.service';
import { CategoriesService } from '../core/services/categories.service';
import { tap } from 'rxjs/internal/operators';
import { GroupsService } from '../groups/groups.service';
import { findById, filterByIds } from '../shared/utils/filters-utils';

export const TransactionTypes = [
  {
    key: TransactionType.DEPOSIT,
    name: 'Внесение средств'
  },
  {
    key: TransactionType.PAYMENT,
    name: 'Оплата'
  },
  {
    key: TransactionType.WITHDRAWAL,
    name: 'Снятие'
  }
];

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  list: Student[];

  constructor(private http: CrmHttpService,
              private sourceService: SourcesService,
              private langService: LangsService,
              private levelsService: LevelsService,
              private groupService: GroupsService,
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
            source: sources.filter(filterByIds(item.sources)),
            lang: langs.find(it => it.id === item.lang_id),
            level: levels.find(it => it.id === item.level_id),
            category: categories.find(it => it.id === item.category_id)
          });
        });

        console.log('list', list);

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
            source: sources.filter(filterByIds(student.sources)),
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

  loadTransactions(studentId: number): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`transactions/student/${studentId}`);
  }

  deleteTransaction(id: number): Observable<BaseResponse> {
    return this.http.delete<BaseResponse>(`transactions/${id}`);
  }

  loadBalance(id: number): Observable<number> {
    return this.http.get<BalanceResponse>(`students/${id}/balance`)
      .pipe(
        map(response => response.balance)
      );
  }

  addTransaction(studentId: number, form): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`transactions/student/${studentId}`, form);
  }

  getAttendances(studentId: number): Observable<AttendanceStudent[]> {
    return this.http.get<AttendanceStudent[]>(`students/${studentId}/attendances`);
  }

  getAttendancesData(studentId: number): Observable<AttendanceStudentData[]> {
    return forkJoin(
      this.getAttendances(studentId),
      this.groupService.getList()
    ).pipe(
      map(data => {
        const [attendances, groups] = data;
        const list: AttendanceStudentData[] = [];
        attendances.forEach(item => {
          list.push({
            ...item,
            group: groups.find(findById(item.group_id))
          });
        });
        return list;
      })
    );
  }

  loadTeachersLoyalty(studentId: number): Observable<TeacherLoyalty[]> {
    return this.http.get<TeacherLoyalty[]>(`students/${studentId}/loyalty`);
  }

  updateTeacherRate(studentId: number, teacherId: number, loyalty: number): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`students/${studentId}/loyalty`, {
      teacher_id: teacherId,
      loyalty
    });
  }
}
