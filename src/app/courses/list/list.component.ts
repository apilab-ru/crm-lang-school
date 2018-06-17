import {Component, OnInit, ViewChild} from '@angular/core';
import {Course, CourseData, Teacher} from '../../api';
import {CoursesService} from '../courses.service';
import {filterByString} from '../../shared/utils/filters-utils';
import {CoursesEditComponent} from '../../courses/edit/edit.component';

interface TableEvent {
    row: Teacher;
    type: string;
}

@Component({
    selector: 'app-courses-list',
    templateUrl: './list.component.html',
    styleUrls: ['./list.component.css']
})
export class CoursesListComponent implements OnInit {

    loading = false;

    list: CourseData[] = [];

    name: string;

    lang: string;

    @ViewChild(CoursesEditComponent) coursesEdit: CoursesEditComponent;

    constructor(private coursesService: CoursesService) {
    }

    ngOnInit() {
        this.reload();
    }

    get listFromFilter(): Course[] {
        return this.list
            .filter(this.filterByName.bind(this))
            .filter(this.filterByLang.bind(this));
    }

    filterByName(item: CourseData): boolean {
        if (!this.name) {
            return true;
        }
        return filterByString(item.name, this.name);
    }

    filterByLang(item: CourseData): boolean {
        if (!this.lang) {
            return true;
        }
        return item.lang ? filterByString(item.lang.name, this.lang) : false;
    }

    reload(): void {
        this.loading = true;
        this.coursesService
            .getListData()
            .subscribe(list => {
                this.list = list;
                this.loading = false;
            }, error => {
                this.loading = false;
            });
    }

    onClick(event: TableEvent): void {
    }

    add(): void {
        this.coursesEdit.open();
    }

    edit(id: number): void {
        this.coursesEdit.open(this.list.find(it => it.id === id));
    }

    onSave(): void {
        this.reload();
    }

    delete(id: number): void {
        if (confirm('Удалить данные педагога?')) {
            this.coursesService.delete(id).subscribe(() => this.reload());
        }
    }
}
