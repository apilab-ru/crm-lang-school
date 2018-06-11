import { Component, OnInit, ViewChild } from '@angular/core';
import { Student } from '../../api';
import { StudentService } from '../student.service';
import { Router } from '@angular/router';
import { filterByString } from '../../shared/utils/filters-utils';
import { StudentsEditComponent } from '../edit/edit.component';

interface TableEvent {
  row: Student;
  type: string;
}

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.css']
})
export class StudentsListComponent implements OnInit {

  students: Student[] = [];

  name: string;

  phone: string;

  loading = false;

  @ViewChild(StudentsEditComponent) studentEdit: StudentsEditComponent;

  constructor(private studentService: StudentService,
              private router: Router) {
  }

  get listFromFilter(): Student[] {
    return this.students
      .filter(this.filterByName.bind(this))
      .filter(this.filterByPhone.bind(this));
  }

  filterByName(item: Student): boolean {
    if (!this.name) {
      return true;
    }
    return filterByString(item.name, this.name);
  }

  filterByPhone(item: Student): boolean {
    if (!this.phone) {
      return true;
    }
    return filterByString(item.phone, this.phone);
  }

  ngOnInit(): void {
    this.reload();
  }

  reload(): void {
    this.studentService
      .getList()
      .subscribe(list => this.students = list);
  }

  onClick(event: TableEvent): void {
    if (event.type === 'click') {
      this.router.navigate(['students', event.row.id]);
    }
  }

  addStudent(): void {
    this.studentEdit.open();
  }

  editStudent(id: number): void {
    this.studentEdit.open(this.students.find(it => it.id === id));
  }

  onSave(): void {
    this.reload();
  }

  deleteStudent(id: number): void {
    if (confirm('Удалить ученика?')) {
      this.studentService.deleteStudent(id)
        .subscribe(
          succes => {
            alert('Ученик удалён');
            this.reload();
          },
          error => {
            alert('Ошибка удаления');
          }
        );
    }
  }
}
