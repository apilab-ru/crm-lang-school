import { Component, OnInit, ViewChild } from '@angular/core';
import { GroupBrowseService } from '../group-browse.service';
import { GroupData, Student } from '../../../../api';
import { map, mergeMap, startWith, takeUntil, tap } from 'rxjs/operators';
import { Observable } from 'rxjs';
import { GroupsService } from '../../../core/services/groups.service';
import { SpinnerService } from '../../../core/spinner.service';
import { StudentService } from '../../../core/services/student.service';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { ConfirmService } from '../../../core/services/confirm.service';
import { FormControl } from '@angular/forms';
import { filterByString } from '../../../shared/utils/filters-utils';
import { ManagedComponent } from '../../../shared/managed-component';

@Component({
  selector: 'app-students',
  templateUrl: './students.component.html',
  styleUrls: ['./students.component.scss']
})
export class GroupStudentsComponent extends ManagedComponent implements OnInit {

  group: GroupData;

  students: Student[] = [];

  fullList: Student[] = [];

  filteredStudents: Student[];

  studentControl = new FormControl();

  @ViewChild('addStudent') addStudent: ModalComponent;

  constructor(
    private groupBrowseService: GroupBrowseService,
    private spinner: SpinnerService,
    private studentService: StudentService,
    private confirmService: ConfirmService,
    private groupService: GroupsService,
  ) {
    super();
  }

  get studentsAvailable(): Student[] {
    return this.fullList.filter(
      item => !this.students.find(it => it.id === item.id)
    );
  }

  ngOnInit(): void {
    this.groupBrowseService
      .getGroup()
      .pipe(
        tap(group => this.group = group),
        mergeMap(() => this.loadListStudents())
      )
      .subscribe();

    this.studentService
      .getFullList()
      .subscribe(list => this.fullList = list);

    this.filteredStudents = this.studentsAvailable;
    this.studentControl
      .valueChanges
      .pipe(
        takeUntil(this.destroyed),
      ).subscribe(state => {
        if (state) {
          this.filteredStudents = this.filterStudents(state);
        } else {
          this.filteredStudents = this.studentsAvailable;
        }
      });
  }

  displayFn(student?: Student): string | undefined {
    return student ? student.name : undefined;
  }

  loadListStudents(): Observable<Student[]> {
    this.spinner.show();
    return this.groupService
      .getListStudents(this.group.id)
      .pipe(
        tap(list => this.students = list),
        tap(
          () => this.spinner.hide(),
          () => this.spinner.hide()
        )
      );
  }

  reload(): void {
    this.loadListStudents().subscribe(() => {
      this.filteredStudents = this.studentsAvailable
    });
  }

  deleteStudent(id: number): void {
    this.confirmService
      .confirm('Удалить ученика из списка группы?')
      .subscribe(() => {
        this.spinner.show();
        this.groupService
          .deleteStudent(this.group.id, id)
          .pipe(mergeMap(() => this.loadListStudents()))
          .subscribe();
      });
  }

  openAddStudent(): void {
    this.addStudent.open();
    this.studentControl.setValue(null);
  }

  send(): void {
    this.spinner.show();
    this.groupService
      .addStudent(this.group.id, this.studentControl.value.id)
      .subscribe(() => {
        this.spinner.hide();
        this.reload();
        this.addStudent.close();
      }, () => {
        this.spinner.hide();
      });
  }

  isDisabled(): boolean {
    return !this.studentControl.value || !this.studentControl.value.id;
  }

  private filterStudents(state: string): Student[] {
    return this.studentsAvailable
      .filter(student => filterByString(student.name, state));
  }
}


