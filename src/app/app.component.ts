import { Component, OnInit } from '@angular/core';
import { UserService } from './core/user.service';
import { User } from './api';

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css']
})
export class AppComponent implements OnInit {
  title = 'app';

  user: User;

  year: string;

  constructor(private userService: UserService) {
  }

  ngOnInit(): void {
    this.userService.getUser()
      .subscribe(user => {
        this.user = user;
      });

    this.year = new Date().getFullYear().toString();
  }

}
