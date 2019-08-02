import { Component, OnInit } from '@angular/core';
import { UserService } from '../../core/user.service';
import { RoleDto, User, USER_ROLE_LIST, UserRole } from '../../../api';

@Component({
  selector: 'app-user',
  templateUrl: './user.component.html',
  styleUrls: ['./user.component.css']
})
export class UserComponent implements OnInit {

  user: User;

  userRoleList = USER_ROLE_LIST;

  isOpen = false;

  constructor(private userService: UserService) {
  }

  ngOnInit(): void {
    this.userService
      .getUser()
      .subscribe(user => this.user = user);
  }

  get isCorporate(): boolean {
    return this.user && this.user.role === UserRole.corporate;
  }

  get isStudent(): boolean {
    return this.user && this.user.role === UserRole.student;
  }

  get isTeacher(): boolean {
    return this.user && this.user.role === UserRole.teacher;
  }

  get role(): RoleDto {
    return this.user && this.userRoleList.find(role => role.key === this.user.role);
  }

  logout(): void {
    this.close();
    this.userService.logout();
  }

  close(): void {
    this.isOpen = false;
  }

}
