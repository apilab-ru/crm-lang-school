import { Component, OnInit, ViewChild } from '@angular/core';
import {
  Student,
  Transaction,
  TRANSACTION_TYPE_MAP,
  TRANSACTION_TYPES,
  TransactionType,
  TransactionTypeDto,
  TransactionUserCorporate
} from '../../../api';
import { CorporateUserService } from '../../core/services/corporate-user.service';
import { CorporateBrowseService } from '../browse.service';
import { takeUntil } from 'rxjs/operators';
import { ManagedComponent } from '../../shared/managed-component';
import { CorporateTransactionsAddComponent } from './add/add.component';
import { LayoutService } from '../../core/services/layout.service';

@Component({
  selector: 'app-transactions',
  templateUrl: './transactions.component.html',
  styleUrls: ['./transactions.component.scss']
})
export class CorporateTransactionsComponent extends ManagedComponent implements OnInit {

  loading: boolean;

  list: TransactionUserCorporate[] = [];

  type: TransactionType;

  readonly types = TRANSACTION_TYPES;

  private userId: number;

  @ViewChild(CorporateTransactionsAddComponent) private transactionAdd: CorporateTransactionsAddComponent;

  private readonly transactionTypeMap = TRANSACTION_TYPE_MAP;

  constructor(
    private service: CorporateUserService,
    private browseService: CorporateBrowseService,
    private layoutService: LayoutService,
  ) {
    super();
  }

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  get listFromFilter(): TransactionUserCorporate[] {
    return this.list
      .filter(this.filterByType.bind(this));
  }

  filterByType(item: Transaction): boolean {
    return !this.type ? true : item.type === this.type;
  }

  getType(item: Transaction): TransactionTypeDto {
    return this.transactionTypeMap.get(item.type);
  }

  getLinkStudent(student: Student): any[] {
    return ['/students', student.id];
  }

  ngOnInit(): void {
    this.browseService
      .userChange
      .pipe(takeUntil(this.destroyed))
      .subscribe(userId => {
        this.userId = userId;
        this.load(userId);
      });
  }

  load(id: number): void {
    this.loading = true;
    this.service
      .loadTransactionsData(id)
      .subscribe(list => this.list = list)
      .add(() => this.loading = false);
  }

  add(): void {
    this.browseService
      .user
      .subscribe(user => this.transactionAdd.open(user));
  }

  refresh(): void {
    this.load(this.userId);
    this.browseService.refreshBalance().subscribe();
  }

}
