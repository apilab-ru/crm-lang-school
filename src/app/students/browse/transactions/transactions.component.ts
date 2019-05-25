import { Component, OnInit, ViewChild } from '@angular/core';
import { StudentService } from '../../../core/services/student.service';
import { DateDto, StudentData, Transaction, TRANSACTION_TYPES, TransactionType } from '../../../../api';
import { StudentBrowseService } from '../student-browse.service';
import { mergeMap, take, tap } from 'rxjs/internal/operators';
import { AddTransactionComponent } from './add-transaction/add-transaction.component';
import { ConfirmService } from '../../../core/services/confirm.service';
import { DateService } from '../../../core/date.service';
import { SortFunction } from '../../../shared/grid/utils';

@Component({
  templateUrl: './transactions.component.html',
  styleUrls: ['./transactions.component.scss']
})
export class StudentTransactionsComponent implements OnInit {

  loading = false;

  transactions: Transaction[] = [];

  student: StudentData;

  balance: number;

  type: TransactionType;

  types = TRANSACTION_TYPES;

  @ViewChild(AddTransactionComponent) addTransaction: AddTransactionComponent;

  constructor(private studentService: StudentService,
              private confirmService: ConfirmService,
              private dateService: DateService,
              private studentBrowseService: StudentBrowseService) {
  }

  ngOnInit(): void {
    this.load();
  }

  get listFromFilter(): Transaction[] {
    return this.transactions
      .filter(this.filterByType.bind(this));
  }

  filterByType(item: Transaction): boolean {
    return !this.type ? true : item.type === this.type;
  }

  getNameType(type: string): string {
    return this.types.find(it => it.key === type).name;
  }

  load(): void {
    this.loading = true;
    this.studentBrowseService
      .getStudent()
      .pipe(
        tap(student => this.student = student),
        mergeMap(student => this.studentService.loadTransactions(student.id)),
        take(1)
      )
      .subscribe(list => this.transactions = list)
      .add(() => this.loading = false);

    this.studentBrowseService
      .getStudent()
      .pipe(
        mergeMap(student => this.studentService.loadBalance(student.id)),
        tap(balance => this.balance = balance)
      ).subscribe();
  }

  deleteTransaction(id: number): void {
    this.confirmService
      .confirm('Удалить транзакцию?')
      .pipe(mergeMap(() => this.studentService.deleteTransaction(id)))
      .subscribe(() => this.load());
  }

  onSave(): void {
    this.load();
  }

  add(): void {
    this.addTransaction.open();
  }

  get dateSort(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

}
