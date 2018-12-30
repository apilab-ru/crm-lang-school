export interface RoleDto {
  name: string;
  key: UserRole;
}

export enum UserRole {
  manager = 'manager',
  admin = 'admin',
  corporate = 'corporate',
  teacher = 'teacher',
  student = 'student'
}

export const EMPLOYEE_ROLE_LIST = [
  {
    name: 'Администратор',
    key: UserRole.admin
  },
  {
    name: 'Менеджер',
    key: UserRole.manager
  },
  {
    name: 'Корпоративный',
    key: UserRole.corporate
  }
];

export const USER_ROLE_LIST = [
  {
    name: 'Администратор',
    key: UserRole.admin
  },
  {
    name: 'Менеджер',
    key: UserRole.manager
  },
  {
    name: 'Корпоративный',
    key: UserRole.corporate
  },
  {
    name: 'Ученик',
    key: UserRole.student
  },
  {
    name: 'Педагог',
    key: UserRole.teacher
  }
];

export interface Entity {
  name: string;
}

export interface User extends Entity {
  id: number;
  email: string;
  photo?: string;
  role: UserRole;
  cookie?: string;
}

export interface UserClient extends User {
  company: string;
}

export enum UserAuthType {
  user = 'user',
  student = 'student',
  teacher = 'teacher'
}

export const USER_AUTH_TYPE_LIST = [
  {
    key: UserAuthType.user,
    name: 'Пользователь'
  },
  {
    key: UserAuthType.student,
    name: 'Ученик'
  },
  {
    key: UserAuthType.teacher,
    name: 'Педагог'
  }
];
