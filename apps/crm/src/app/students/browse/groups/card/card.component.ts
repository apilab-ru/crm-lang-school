import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { FormBuilder } from '@angular/forms';
import { NoticeService } from '../../../../shared/notice.service';
import { StudentBrowseService } from '../../student-browse.service';
import { GroupsService } from '../../../../groups/groups.service';
import { GroupStudent, StudentData, StudentType } from '../../../../../api';
import { SpinnerService } from '../../../../core/spinner.service';
import { ConfirmService } from '../../../../core/services/confirm.service';
import { StudentService } from '../../../student.service';

@Component({
  selector: 'app-student-group-card',
  templateUrl: './card.component.html',
  styleUrls: ['./card.component.scss']
})
export class StudentGroupCardComponent implements OnInit {

  @Input() group: GroupStudent;

  @Output() eventDeleteGroup = new EventEmitter<number>();

  @Output() eventCreateContract = new EventEmitter<void>();

  student: StudentData;

  constructor(private fb: FormBuilder,
              private studentBrowseService: StudentBrowseService,
              private studentService: StudentService,
              private spinner: SpinnerService,
              private groupService: GroupsService,
              private notice: NoticeService,
              private confirmService: ConfirmService) {
  }

  ngOnInit(): void {
    this.studentBrowseService
      .getStudent()
      .subscribe(student => this.student = student);
  }

  get isSimple(): boolean {
    return this.student && this.student.type === StudentType.simple;
  }

  updateLoyalty(rate: number): void {
    // No mark yet: the group comes without `loyalty`.
    this.group.loyalty = {
      teacher_id: this.group.teacher_id,
      loyalty: rate
    };
    this.studentService
      .updateTeacherRate(this.student.id, this.group.teacher_id, rate)
      .subscribe(() => {
        this.notice.complete('Оценка педагогу сохранена');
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

  getWidthProgress(group: GroupStudent): string {
    return group.course && (group.attendee_count / group.course.lessons * 100 + '%');
  }

  createContract(): void {
    this.eventCreateContract.emit();
  }

}
