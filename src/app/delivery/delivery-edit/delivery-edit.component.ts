import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import {
  BaseResponse,
  DeliveryContactType,
  DeliveryContactTypeMap,
  DeliveryDetails,
  DeliveryStatus,
  DeliveryStatusMap
} from '../../../api';
import { ModalComponent } from '../../shared/modal/modal.component';
import { TextareaComponent } from '../../shared/forms/textarea/textarea.component';
import { DateService } from '../../core/date.service';
import { SpinnerService } from '../../core/spinner.service';
import { DeliveryService } from '../../core/services/delivery.service';
import { finalize, tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { NoticeService } from '../../shared/notice.service';
import { FilterQuery } from '../../core/services/filter-query.service';
import { Router } from '@angular/router';

type FilterDto = {[key: string]: any};

@Component({
  selector: 'app-delivery-edit',
  templateUrl: './delivery-edit.component.html',
  styleUrls: ['./delivery-edit.component.scss']
})
export class DeliveryEditComponent {

  form: FormGroup;
  delivery: DeliveryDetails;
  deliveryId: number;
  filter: FilterDto;

  count: number;
  contactType: DeliveryContactType;

  readonly contactTypeMap = DeliveryContactTypeMap;
  readonly statusMap = DeliveryStatusMap;

  @ViewChild(ModalComponent) private modal: ModalComponent;
  @ViewChild('messageTextarea') private messageTextarea: TextareaComponent;

  @Output() addUpdate = new EventEmitter<void>();

  get isEditMode(): boolean {
    return !!this.deliveryId;
  }

  constructor(
    private fb: FormBuilder,
    private dateService: DateService,
    private spinner: SpinnerService,
    private deliveryService: DeliveryService,
    private notice: NoticeService,
    private router: Router,
  ) {
    this.createForm();
  }

  open(deliveryId: number): Promise<DeliveryDetails> {
    this.form.enable();
    return new Promise<DeliveryDetails>(resolve => {
      this.spinner.show();
      this.modal.open();
      this.deliveryId = deliveryId;
      this.deliveryService
        .loadDelivery(deliveryId)
        .pipe(finalize(() => this.spinner.hide()))
        .subscribe(delivery => {
          this.delivery = delivery;
          this.filter = JSON.parse(delivery.filter);
          this.count = delivery.count;
          this.contactType = delivery.contact_type;
          this.form.patchValue({
            ...delivery,
            time: {
              hour: delivery.date.hour,
              minute: delivery.date.minute
            }
          });
          resolve(delivery);
        });
    });
  }

  show(deliveryId: number): void {
    this.open(deliveryId).then(() => {
      this.form.disable();
    });
  }

  create(contactType: DeliveryContactType, filter: FilterDto, count: number): void {
    this.modal.open();
    this.filter = filter;
    this.contactType = contactType;
    this.count = count;
    this.resetForm();
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.spinner.show();
    this.sendAction()
      .pipe(finalize(() => this.spinner.hide()))
      .subscribe(() => {
        this.addUpdate.emit();
        this.close();
      });
  }

  insertTag(tag: string): void {
    this.messageTextarea.insertInCursorPosition(tag);
  }

  isDisabled(status: DeliveryStatus): boolean {
    if (this.isEditMode) {
      return false;
    } else {
      return status !== DeliveryStatus.PLANNED;
    }
  }

  getLink(): string {
    return this.filter &&
    FilterQuery.link(
      this.contactType === DeliveryContactType.STUDENTS ? '/students' : '/leads',
      this.filter
    );
  }

  private sendAction(): Observable<BaseResponse> {
    return this.isEditMode
      ? this.deliveryService.updateDelivery(this.formData(), this.deliveryId)
        .pipe(tap(() => this.notice.complete('Рассылка сохранена')))
      : this.deliveryService.addDelivery(this.formData())
        .pipe(tap(() => this.notice.complete('Рассылка создана')));
  }

  private formData(): DeliveryDetails {
    const row = {
      ...this.form.getRawValue(),
      count: this.count,
      contact_type: this.contactType,
      filter: JSON.stringify(this.filter),
    };
    row.date = {
      ...row.date,
      ...row.time
    };
    delete row.time;

    return row;
  }

  private createForm(): void {
    this.form = this.fb.group({
      status: '',
      date: '',
      time: '',
      name: '',
      message: ''
    });
  }

  private resetForm(): void {
    this.form.enable();
    this.form.reset({
      status: DeliveryStatus.PLANNED,
      date: this.dateService.getDtoNow(),
      time: this.dateService.getTimeNow()
    });
  }

}
