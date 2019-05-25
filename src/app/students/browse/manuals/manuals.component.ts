import { Component, OnInit } from '@angular/core';
import { Link, User, UserRole } from '../../../../api';
import { StudentBrowseService } from '../student-browse.service';
import { SpinnerService } from '../../../core/spinner.service';
import { UserService } from '../../../core/user.service';
import { filter, mergeMap, take } from 'rxjs/operators';
import { StudentService } from '../../../core/services/student.service';
import { NoticeService } from '../../../shared/notice.service';

@Component({
  selector: 'app-manuals',
  templateUrl: './manuals.component.html',
  styleUrls: ['./manuals.component.scss']
})
export class StudentBrowseManualsComponent implements OnInit {

  links: Link[] = [];

  linksStudent: Link[] = [];

  user: User;

  constructor(
    private notice: NoticeService,
    private spinner: SpinnerService,
    private studentBrowseService: StudentBrowseService,
    private studentService: StudentService,
    private userService: UserService,
  ) {
  }

  get isEditable(): boolean {
    return this.user && this.checkEditUser();
  }

  get isShowPlaceholder(): boolean {
    return !this.isEditable && !this.links.length && !this.linksStudent.length;
  }

  ngOnInit(): void {
    this.load();

    this.userService
      .getUser()
      .pipe(
        filter(user => !!user),
        take(1)
      ).subscribe(user => this.user = user);
  }

  saveLinksStudent(): void {
    this.spinner.show();
    this.studentBrowseService
      .getStudent()
      .pipe(
        mergeMap(student => this.studentService.updateStudentLinks(student.id, this.linksStudent))
      ).subscribe(() => {
        this.notice.complete('Ссылки сохранены');
        this.spinner.hide();
      })
      .add(() => this.spinner.hide());
  }

  private checkEditUser(): boolean {
    switch (this.user.role) {
      case UserRole.admin:
      case UserRole.manager:
      case UserRole.teacher:
        return true;

      default:
        return false;
    }
  }

  private load(): void {
    this.spinner.show();
    this.studentBrowseService
      .getManuals()
      .subscribe(manuals => {
        this.links = manuals.links;
        this.linksStudent = manuals.linksStudent;
      })
      .add(() => this.spinner.hide());
  }

}
