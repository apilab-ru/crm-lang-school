import { Injectable } from '@angular/core';
import { CrmHttpService } from '../core/crm-http.service';
import { forkJoin, Observable } from 'rxjs';
import { BalanceResponse, BaseResponse, Transaction, TransactionEntity, TransactionUserCorporate } from '../../api';
import { StudentService } from '../students/student.service';
import { map } from 'rxjs/operators';

@Injectable({
  providedIn: 'root'
})
export class CorporateUserService {

  constructor(
    private http: CrmHttpService,
    private studentService: StudentService
  ) {
  }

  loadTransactionsData(userId: number): Observable<TransactionUserCorporate[]> {
    return forkJoin(
      this.studentService.getFullList(),
      this.loadTransactions(userId)
    ).pipe(
      map(data => {
        const [students, transactions] = data;
        return transactions.map(transaction => {
          return {
            ...transaction,
            student: !this.isStudentTransaction(transaction) ? null
              : students.find(s => s.id === transaction.entity_id)
          };
        });
      })
    );
  }

  addTransaction(userId: number, form): Observable<BaseResponse> {
    return this.http.post<BaseResponse>(`transactions/user/${userId}`, form);
  }

  loadBalance(id: number): Observable<number> {
    return this.http.get<BalanceResponse>(`transactions/corporate-user/${id}/balance`)
      .pipe(
        map(response => response.balance)
      );
  }

  private isStudentTransaction(transaction: Transaction): boolean {
    return transaction.entity_type === TransactionEntity.STUDENT;
  }

  private loadTransactions(userId: number): Observable<Transaction[]> {
    return this.http.get<Transaction[]>(`transactions/corporate-user/${userId}`);
  }
}
