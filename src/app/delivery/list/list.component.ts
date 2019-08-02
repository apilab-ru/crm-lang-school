import { Component, OnInit, ViewChild } from '@angular/core';
import { LayoutService } from '../../core/services/layout.service';
import { GridState } from '../../shared/grid/interfaces';
import { SortFunction } from '../../shared/grid/utils';
import {
  DateDto,
  Delivery,
  DeliveryContactType,
  DeliveryContactTypeMap,
  DeliveryItem,
  DeliveryStatus,
  DeliveryStatusMap
} from '../../../api';
import { DateService } from '../../core/date.service';
import { DeliveryService } from '../../core/services/delivery.service';
import { DeliveryEditComponent } from '../delivery-edit/delivery-edit.component';
import { SpinnerService } from '../../core/spinner.service';
import { finalize, mergeMap, takeUntil, tap } from 'rxjs/operators';
import { ConfirmService } from '../../core/services/confirm.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ManagedComponent } from '../../shared/managed-component';

interface Filter {
  active: boolean;
  statusList: DeliveryStatus[];
  contactType?: DeliveryContactType;
}

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class DeliveryListComponent extends ManagedComponent implements OnInit {

  state: GridState;
  contactTypeMap = DeliveryContactTypeMap;
  statusMap = DeliveryStatusMap;
  loading: boolean;
  listFromFilter: DeliveryItem[];
  list: DeliveryItem[];

  form: FormGroup;

  private readonly baseFilter: Filter = {
    active: true,
    statusList: [DeliveryStatus.PLANNED, DeliveryStatus.PROCESS]
  };

  @ViewChild(DeliveryEditComponent) private deliveryEdit: DeliveryEditComponent;

  get isMobile(): boolean {
    return this.layoutService.isMobile;
  }

  get dateCompare(): SortFunction {
    return (a: DateDto, b: DateDto) => {
      return this.dateService.dateDtoCompare(a, b);
    };
  }

  get filter(): Filter {
    return this.form.getRawValue() as Filter;
  }

  constructor(
    private layoutService: LayoutService,
    private dateService: DateService,
    private deliveryService: DeliveryService,
    private spinner: SpinnerService,
    private confirmService: ConfirmService,
    private fb: FormBuilder,
  ) {
    super();
    this.createForm();
  }

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.loading = true;
    this.deliveryService
      .getList()
      .subscribe(list => {
        this.list = list;
        this.listFromFilter = this.getListFromFilter();
        this.loading = false;
      }, error => {
        this.loading = false;
      });
  }

  getListFromFilter(): Delivery[] {
    return this.list
      .filter(this.filterByActive.bind(this))
      .filter(this.filterByStatusList.bind(this))
      .filter(this.filterByContactType.bind(this));
  }

  cancel(id: number): void {
    this.confirmService
      .confirm('Отменить и остановить рассылку?')
      .pipe(
        tap(() => this.spinner.show()),
        mergeMap(() =>  this.deliveryService.cancelDelivery(id)),
        finalize(() => this.spinner.hide())
      )
      .subscribe(() => {
        this.reload();
      });
  }

  edit(id: number): void {
    this.deliveryEdit.open(id);
  }

  show(delivery: Delivery): void {
    this.deliveryEdit.show(delivery.id);
  }

  onAddUpdate(): void {
    this.reload();
  }

  isEditable(item: Delivery): boolean {
    return item.status === DeliveryStatus.PLANNED;
  }

  isCancelable(item: Delivery): boolean {
    return item.status !== DeliveryStatus.COMPLETED && item.active;
  }

  private createForm(): void {
    this.form = this.fb.group({
      active: this.baseFilter.active,
      statusList: [this.baseFilter.statusList],
      contactType: ''
    });

    this.form
      .valueChanges
      .pipe(takeUntil(this.destroyed))
      .subscribe(() => this.listFromFilter = this.getListFromFilter());
  }

  private filterByActive(item: Delivery): boolean {
    if (this.filter.active !== true && this.filter.active !== false) {
      return true;
    }
    return item.active === this.filter.active;
  }

  private filterByStatusList(item: Delivery): boolean {
    if (!this.filter.statusList || this.filter.statusList.length === 0) {
      return true;
    }
    return this.filter.statusList.includes(item.status);
  }

  private filterByContactType(item: Delivery): boolean {
    if (!this.filter.contactType) {
      return true;
    }
    return this.filter.contactType === item.contact_type;
  }
}
