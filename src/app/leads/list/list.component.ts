import {Component, OnInit} from '@angular/core';
import { Lead, UserRole} from '../../api';

@Component({
    selector: 'app-list',
    templateUrl: './list.component.html',
    styleUrls: ['./list.component.css']
})
export class LeadsListComponent implements OnInit {

    mock: Lead[] = [
        {
            id: 1,
            name: 'Максим',
            source_id: 0,
            email: 'maks@maks.ru',
            comment: 'Максим'
        },
        {
            id: 1,
            name: 'Иван',
            source_id: 1,
            email: 'ivan@ivan.ru',
            comment: 'Иван'
        }
    ];

    constructor() {
    }

    ngOnInit() {
    }

    get listFromFilter(): Lead[] {
        return this.mock;
    }
}
