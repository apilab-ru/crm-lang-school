import { Route } from '@angular/router';
import { UserRole } from '../api';
import { RoleGuard } from './core/role.guard';

export class RouteData {

  roles: UserRole[];

  constructor(public name: string,
              public icon: string = null,
              public description: string = null) {
  }
}

export interface MenuItem extends Route {
  data: RouteData;
  isHidden?: boolean;
  hideForRoles?: UserRole[];
}

export const MENU_ITEMS: MenuItem[] = [
  {
    path: '',
    loadChildren: './dashboard/dashboard.module#DashboardModule',
    pathMatch: 'full',
    data: {
      name: 'Статистика',
      icon: 'bar-chart',
      description: 'Графики статистики',
      roles: [UserRole.admin, UserRole.manager]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'users',
    loadChildren: './users/users.module#UsersModule',
    data: {
      name: 'Пользователи',
      icon: 'user',
      description: 'Администраторы и менеджеры системы',
      roles: [UserRole.admin, UserRole.manager]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'users/corporate',
    isHidden: true,
    loadChildren: './corporate/corporate.module#CorporateUserModule',
    data: {
      name: 'Личный кабинет',
      icon: 'user',
      description: 'Личный кабинет',
      roles: [UserRole.corporate, UserRole.admin, UserRole.manager]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'students',
    loadChildren: './students/students.module#StudentsModule',
    hideForRoles: [UserRole.corporate],
    data: {
      name: 'Ученики',
      icon: 'students',
      description: null,
      roles: [UserRole.admin, UserRole.manager, UserRole.corporate],
    }
  },
  {
    path: 'leads',
    loadChildren: './leads/leads.module#LeadsModule',
    data: {
      name: 'Лиды',
      icon: 'lead',
      description: 'Возможные ученики',
      roles: [UserRole.admin, UserRole.manager]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'delivery',
    loadChildren: './delivery/delivery.module#DeliveryModule',
    data: {
      name: 'Рассылки',
      icon: 'paper-plane',
      description: 'Статус рассылок',
      roles: [UserRole.admin, UserRole.manager]
    },
    canActivate: [RoleGuard]
  },
  {
    path: 'groups',
    hideForRoles: [UserRole.corporate],
    loadChildren: './groups/groups.module#GroupsModule',
    data: {
      name: 'Группы',
      icon: 'university',
      description: 'Учебные группы',
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher, UserRole.corporate]
    }
  },
  {
    path: 'courses',
    loadChildren: './courses/courses.module#CoursesModule',
    data: {
      name: 'Курсы',
      icon: 'puzzle',
      description: 'Доп.занятия для разных языков',
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher, UserRole.student]
    }
  },
  {
    path: 'teachers',
    loadChildren: './teachers/teachers.module#TeachersModule',
    data: {
      name: 'Педагоги',
      icon: 'teacher',
      description: null,
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher]
    }
  },
  {
    path: 'langs',
    loadChildren: './langs/langs.module#LangsModule',
    data: {
      name: 'Языки',
      icon: 'font',
      description: null,
      roles: [UserRole.admin, UserRole.manager, UserRole.teacher, UserRole.student]
    }
  },
  {
    path: 'sources',
    loadChildren: './sources/sources.module#SourcesModule',
    data: {
      name: 'Источники',
      icon: 'rss',
      description: null,
      roles: [UserRole.admin]
    }
  },
  {
    path: 'statuses',
    loadChildren: './statuses/statuses.module#StatusesModule',
    data: {
      name: 'Статусы',
      icon: 'tie',
      description: null,
      roles: [UserRole.admin]
    }
  }
];
