import { Component, OnInit } from '@angular/core';
import { UserService } from '../../core/user.service';
import { User } from '../../api';

@Component({
  selector: 'app-side-bar',
  templateUrl: './side-bar.component.html',
  styleUrls: ['./side-bar.component.css']
})
export class SideBarComponent implements OnInit {

  user: User;

  constructor(private userSerive: UserService) {
  }

  ngOnInit(): void {
    this.userSerive
      .getUser()
      .subscribe(user => this.user = user);
  }

}
