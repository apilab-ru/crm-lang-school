import { Component, OnInit, ViewChild } from '@angular/core';
import { GroupBrowseService } from '../group-browse.service';
import { GroupData, Student } from '../../../../api';
import { mergeMap, tap } from 'rxjs/internal/operators';
import { Observable } from 'rxjs';
import { GroupsService } from '../../../core/services/groups.service';
import { SpinnerService } from '../../../core/spinner.service';
import { StudentService } from '../../../core/services/student.service';
import { ModalComponent } from '../../../shared/modal/modal.component';
import { ConfirmService } from '../../../core/services/confirm.service';

@Component({
  selector: 'app-students',
  templateUrl: './students.component.html',
  styleUrls: ['./students.component.scss']
})
export class GroupStudentsComponent implements OnInit {

  group: GroupData;

  students: Student[] = [];

  fullList: Student[] = [];

  selectedStudent: number;

  @ViewChild('addStudent') addStudent: ModalComponent;

  constructor(private groupBrowseService: GroupBrowseService,
              private spinner: SpinnerService,
              private studentService: StudentService,
              private confirmService: ConfirmService,
              private groupService: GroupsService) {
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
        mergeMap(group => this.loadListStudents())
      )
      .subscribe();

    this.studentService
      .getFullList()
      .subscribe(list => this.fullList = list);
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
    this.loadListStudents().subscribe();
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
  }

  send(): void {
    this.spinner.show();
    this.groupService
      .addStudent(this.group.id, this.selectedStudent)
      .subscribe(() => {
        this.spinner.hide();
        this.reload();
        this.addStudent.close();
      }, () => {
        this.spinner.hide();
      });
  }
}


