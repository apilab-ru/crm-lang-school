import { Component, EventEmitter, OnInit, Output, ViewChild } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { StudentService } from '../../../../core/services/student.service';
import { StudentData, TRANSACTION_TYPES, TransactionType } from '../../../../../api';
import { StudentBrowseService } from '../../student-browse.service';
import { ModalComponent } from '../../../../shared/modal/modal.component';
import { SpinnerService } from '../../../../core/spinner.service';
import { take } from 'rxjs/internal/operators';
import { NoticeService } from '../../../../shared/notice.service';

@Component({
  selector: 'app-add-transaction',
  templateUrl: './add-transaction.component.html',
  styleUrls: ['./add-transaction.component.scss']
})
export class AddTransactionComponent implements OnInit {

  form: FormGroup;

  student: StudentData;

  @Output() save = new EventEmitter();

  readonly types = TRANSACTION_TYPES;

  @ViewChild(ModalComponent) private readonly modal: ModalComponent;

  constructor(private studentBrowseService: StudentBrowseService,
              private studentService: StudentService,
              private noticeService: NoticeService,
              private spinner: SpinnerService,
              private fb: FormBuilder) {
    this.initForm();
  }

  ngOnInit(): void {
    this.studentBrowseService
      .getStudent()
      .subscribe(student => this.student = student);
  }

  initForm(): void {
    this.form = this.fb.group({
      type: '',
      value: '',
      description: ''
    });
  }

  open(): void {
    this.modal.open();
    this.form.reset();
    this.form.patchValue({
      type: TransactionType.PAYMENT
    });
  }

  close(): void {
    this.modal.close();
  }

  send(): void {
    this.spinner.show();
    this.studentService.addTransaction(this.student.id, this.form.value)
      .pipe(take(1))
      .subscribe(() => {
        this.save.emit();
        this.close();
        this.noticeService.complete('Транзакция добавлена');
      })
      .add(() => this.spinner.hide());
  }

}
