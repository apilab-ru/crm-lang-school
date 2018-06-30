import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { GroupDataRate } from '../groups.component';
import { FormBuilder, FormGroup } from '@angular/forms';
import { debounceTime } from 'rxjs/internal/operators';
import { NoticeService } from '../../../../shared/notice.service';
import { StudentBrowseService } from '../../student-browse.service';
import { GroupsService } from '../../../../groups/groups.service';
import { StudentData } from '../../../../api';
import { SpinnerService } from '../../../../core/spinner.service';
import { ConfirmService } from '../../../../core/services/confirm.service';

@Component({
  selector: 'app-student-group-card',
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.scss']
})
export class StudentGroupCardComponent implements OnInit {

  @Input() group: GroupDataRate;

  @Output() eventDeleteGroup = new EventEmitter<number>();

  form: FormGroup;

  student: StudentData;

  constructor(private fb: FormBuilder,
              private studentBrowseService: StudentBrowseService,
              private spinner: SpinnerService,
              private groupService: GroupsService,
              private notice: NoticeService,
              private confirmService: ConfirmService) {
    this.form = fb.group({
      rate: 0
    });
  }

  ngOnInit(): void {
    this.form.patchValue({
      rate: this.group.rate
    });

    this.studentBrowseService
      .getStudent()
      .subscribe(student => this.student = student);

    this.form.valueChanges
      .pipe(debounceTime(1500))
      .subscribe(value => {
        const rate = this.form.value.rate;
        this.group.rate = rate;
      });
  }

  deleteGroup(groupId: number): void {
    this.confirmService
      .confirm('Покинуть группу?')
      .subscribe(() => {
        this.spinner.show();
        this.groupService
          .deleteStudent(groupId, this.student.id)
          .subscribe(() => {
            this.spinner.hide();
            this.eventDeleteGroup.emit(groupId);
            this.notice.complete('Ученик покинул группу');
          }, () => {
            this.spinner.hide();
          });
      });
  }

}
