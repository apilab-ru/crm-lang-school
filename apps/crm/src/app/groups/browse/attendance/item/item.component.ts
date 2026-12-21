import { Component, Input, OnInit } from '@angular/core';
import { AttendanceDetail, AttendanceStatus, Group, HOMEWORK_STATUS_LIST, StudentAttendance } from '../../../../../api';
import { GroupsService } from '../../../groups.service';
import { NoticeService } from '../../../../shared/notice.service';
import { FormBuilder, FormGroup } from '@angular/forms';
import { ManagedComponent } from '../../../../shared/managed-component';
import { debounceTime, takeUntil } from 'rxjs/operators';

@Component({
  selector: 'app-attendance-item',
  templateUrl: './item.component.html',
  styleUrls: ['./item.component.scss']
})
export class ItemComponent extends ManagedComponent implements OnInit {

  @Input() item: StudentAttendance;

  @Input() statuses: AttendanceStatus[];

  @Input() group: Group;

  form: FormGroup;

  readonly homeworkStatusList = HOMEWORK_STATUS_LIST;

  private readonly debounceTime = 1500;

  private readonly maxRating = 100;

  constructor(
    private fb: FormBuilder,
    private groupsService: GroupsService,
    private notice: NoticeService
  ) {
    super();
  }

  get statusAttendee(): number {
    return this.statuses && this.statuses[0].id;
  }

  get attendee(): AttendanceDetail {
    return this.item && this.item.attendee;
  }

  ngOnInit(): void {
    this.form = this.fb.group({
      status_id: null,
      rating: null,
      comment: null,
      homework_status: null
    });

    this.form.patchValue({
      // A stored mark without a status is shown as "Не посещал" (0).
      status_id: this.attendee.id && !this.attendee.status_id ? 0 : this.attendee.status_id,
      rating: this.attendee.rating,
      comment: this.attendee.comment,
      homework_status: this.attendee.homework_status
    });

    this.form
      .valueChanges
      .pipe(
        takeUntil(this.destroyed),
        debounceTime(this.debounceTime)
      )
      .subscribe(() => {
        const attendee = this.form.getRawValue();
        // Only an untouched status gets the default: 0 is "Не посещал" and must not be charged.
        this.attendee.status_id = attendee.status_id === null ? this.statusAttendee : attendee.status_id;
        this.attendee.comment = attendee.comment;
        this.attendee.homework_status = attendee.homework_status;

        this.form.patchValue({
          status_id: this.attendee.status_id
        },{
          onlySelf: true,
          emitEvent: false
        });

        if (attendee.rating > this.maxRating) {
          this.form.patchValue({
            rating: this.maxRating
          });
          return;
        }

        this.attendee.rating = attendee.rating;
        this.update();
      });
  }

  update(): void {
    this.groupsService
      .updateStudentAttendance(this.group.id, this.item.dateTime, this.attendee)
      .subscribe(() => {
        this.notice.complete('Посещение изменено');
      });
  }

}
