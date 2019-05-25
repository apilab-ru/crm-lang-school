import { Component, EventEmitter, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { TRANSACTION_TYPES, TransactionType, UserClient } from '../../../../api';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { StudentBrowseService } from '../../../students/browse/student-browse.service';
import { NoticeService } from '../../../shared/notice.service';
import { SpinnerService } from '../../../core/spinner.service';
import { CorporateUserService } from '../../../core/services/corporate-user.service';

@Component({
  selector: 'app-corporate-transactions-add',
  templateUrl: './add.component.html',
  styleUrls: ['./add.component.scss']
})
export class CorporateTransactionsAddComponent {

  form: FormGroup;

  types = TRANSACTION_TYPES;

  @Output() save = new EventEmitter();

  private user: UserClient;

  @ViewChild(ModalComponent) private modal: ModalComponent;

  constructor(
    private studentBrowseService: StudentBrowseService,
    private userService: CorporateUserService,
    private noticeService: NoticeService,
    private spinner: SpinnerService,
    private fb: FormBuilder
  ) {
    this.initForm();
  }


  initForm(): void {
    this.form = this.fb.group({
      type: '',
      value: '',
      description: ''
    });
  }

  open(user: UserClient): void {
    this.user = user;
    this.modal.open();
    this.form.reset();
    this.form.patchValue({
      type: TransactionType.DEPOSIT
    });
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.spinner.show();
    this.userService
      .addTransaction(this.user.id, this.form.value)
      .subscribe(() => {
        this.save.emit();
        this.close();
        this.noticeService.complete('Транзакция добавлена');
      })
      .add(() => this.spinner.hide());
  }

}
