import { Component, OnInit } from '@angular/core';
import { User, UserRole} from '../../api';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class UsersListComponent implements OnInit {

    mock: User[] = [
        {
            id: 1,
            name: 'Василий',
            role: UserRole.admin,
            email: 'vasay@vasya.ru'
        },
        {
            id: 2,
            name: 'Елена',
            role: UserRole.manager,
            email: 'elena@elena.ru'
        },
        {
            id: 3,
            name: 'Ирина',
            role: UserRole.manager,
            email: 'irina@irina.ru'
        }
    ];

  constructor() { }

  ngOnInit() {
  }

    get listFromFilter(): User[] {
        return this.mock;
    }
}
