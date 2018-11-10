import { Route } from '@angular/router';
import { UserRole } from './api';
import { RoleGuard } from './core/role.guard';
import { DocsComponent } from './docs/docs.component';

export class RouteData {

  roles: UserRole[];

  constructor(public name: string,
              public icon: string = null,
              public description: string = null) {
  }
}

export interface MenuItem extends Route {
  data: RouteData;
}

export const MENU_ITEMS: MenuItem[] = [
  {
    path: '',
    loadChildren: './dashboard/dashboard.module#DashboardModule',
    pathMatch: 'full',
    data: {
      'name': 'Статистика',
      'icon': 'bar-chart',
      'description': 'Графики статистики',
      roles: [UserRole.admin, UserRole.manager]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'users',
    loadChildren: './users/users.module#UsersModule',
    data: {
      'name': 'Пользователи',
      'icon': 'user',
      'description': 'Администраторы и менеджеры системы',
      roles: [UserRole.admin]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'students',
    loadChildren: './students/students.module#StudentsModule',
    data: {
      'name': 'Ученики',
      'icon': 'group',
      'description': null,
      roles: [UserRole.admin, UserRole.manager]
    }
  },
  {
    path: 'leads',
    loadChildren: './leads/leads.module#LeadsModule',
    data: {
      'name': 'Лиды',
      'icon': 'paper-plane',
      'description': 'Возможные ученики',
      roles: [UserRole.admin, UserRole.manager]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'groups',
    loadChildren: './groups/groups.module#GroupsModule',
    data: {
      'name': 'Группы',
      'icon': 'university',
      'description': 'Учебные группы',
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher]
    }
  },
  {
    path: 'courses',
    loadChildren: './courses/courses.module#CoursesModule',
    data: {
      'name': 'Курсы',
      'icon': 'puzzle-piece',
      'description': 'Доп.занятия для разных языков',
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher, UserRole.student]
    }
  },
  {
    path: 'teachers',
    loadChildren: './teachers/teachers.module#TeachersModule',
    data: {
      'name': 'Педагоги',
      'icon': 'graduation-cap',
      'description': null,
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher]
    }
  },
  {
    path: 'langs',
    loadChildren: './langs/langs.module#LangsModule',
    data: {
      'name': 'Языки',
      'icon': 'font',
      'description': null,
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher, UserRole.student]
    }
  },
  /*{
    path: 'docs',
    component: DocsComponent,
    data: {
      'name': 'Документы',
      'icon': 'font',
      'description': null,
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher, UserRole.student]
    },
  }*/
];
