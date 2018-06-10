import {Component, OnInit} from '@angular/core';
import {DateDto, Group, UserRole} from '../../api';

@Component({
    selector: 'app-list',
    templateUrl: './list.component.html',
    styleUrls: ['./list.component.css']
})
export class GroupsListComponent implements OnInit {

    mock: Group[] = [
        {
            id: 1,
            status: 0,
            level: 0,
            lang_id: 0,
            courses_id: 0,
            email: 'vasya@vasya.ru',
            comment: 'vasya',
            date_start: {
                year: 2018,
                month: 8,
                day: 16,
            },
            date_end: {
                year: 2018,
                month: 9,
                day: 16,
            },
            teacher_id: 1,
        },
        {
            id: 2,
            status: 1,
            level: 1,
            lang_id: 1,
            courses_id: 1,
            email: 'vasya@vasya.ru',
            comment: 'vasya',
            date_start: {
                year: 2018,
                month: 8,
                day: 16,
            },
            date_end: {
                year: 2018,
                month: 9,
                day: 16,
            },
            teacher_id: 2,
        }
    ];

    constructor() {
    }

    ngOnInit() {
    }

    get listFromFilter(): Group[] {
        return this.mock;
    }
}
