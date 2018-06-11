import { Component, OnInit } from '@angular/core';
import { User } from '../../api';
import { UsersService } from '../users.service';

@Component({
  selector: 'app-list',
  templateUrl: './list.component.html',
  styleUrls: ['./list.component.scss']
})
export class UsersListComponent implements OnInit {

  loading = false;

  users: User[] = [];

  constructor(private usersService: UsersService) {
  }

  ngOnInit(): void {
    this.usersService
      .getList()
      .subscribe(list => this.users = list);

  }

  get listFromFilter(): User[] {
    return this.users;
  }

  onClick(event): void {
  }
}
