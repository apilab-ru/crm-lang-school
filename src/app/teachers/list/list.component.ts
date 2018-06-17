import {Component, OnInit, ViewChild} from '@angular/core';
import {Teacher, UserRole} from '../../api';
import {TeachersService} from '../teachers.service';
import {wrapListenerWithDirtyLogic} from '@angular/core/src/render3/instructions';
import {TeachersEditComponent} from '../edit/edit.component';
import {config} from 'rxjs';

interface TableEvent {
    row: Teacher;
    type: string;
}

@Component({
    selector: 'app-list',
    templateUrl: './list.component.html',
    styleUrls: ['./list.component.scss']
})
export class TeachersListComponent implements OnInit {

    loading = false;

    list: Teacher[] = [];

    @ViewChild(TeachersEditComponent) teachersEdit: TeachersEditComponent;

    constructor(private teachersService: TeachersService) {
    }

    ngOnInit(): void {
        this.reload();
    }

    reload(): void {
        this.teachersService
            .getList()
            .subscribe(list => this.list = list);
    }

    get listFromFilter(): Teacher[] {
        return this.list;
    }

    onClick(event: TableEvent): void {
    }

    add(): void {
        this.teachersEdit.open();
    }

    edit(id: number): void {
        this.teachersEdit.open(this.list.find(it => it.id === id));
    }

    onSave(): void {
        this.reload();
    }

    delete(id: number): void {
        if (confirm('Удалить данные педагога?')) {
            this.teachersService.delete(id).subscribe(() => this.reload());
        }
    }
}
