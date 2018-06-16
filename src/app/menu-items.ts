import { Route } from '@angular/router';
import { DashboardComponent } from './dashboard/dashboard.component';

export class RouteData {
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
    component: DashboardComponent,
    pathMatch: 'full',
    data: new RouteData('Статистика', 'bar-chart', 'Графики статистики')
  },
  {
    path: 'users',
    loadChildren: './users/users.module#UsersModule',
    data: new RouteData('Пользователи', 'user', 'Администраторы и менеджеры системы')
  },
  {
    path: 'students',
    loadChildren: './students/students.module#StudentsModule',
    data: new RouteData('Ученики', 'group')
  },
  {
    path: 'leads',
    loadChildren: './leads/leads.module#LeadsModule',
    data: new RouteData('Лиды', 'paper-plane', 'Возможные ученики')
  },
  {
    path: 'groups',
    loadChildren: './groups/groups.module#GroupsModule',
    data: new RouteData('Группы',  'pencil-square-o', 'Учебные группы')
  },
  {
    path: 'courses',
    loadChildren: './courses/courses.module#CoursesModule',
    data: new RouteData('Курсы',  'pencil-square-o', 'Доп.занятия для разных языков')
  },
  {
    path: 'teachers',
    loadChildren: './teachers/teachers.module#TeachersModule',
    data: new RouteData('Педагоги',  'graduation-cap')
  },
  {
    path: 'langs',
    loadChildren: './langs/langs.module#LangsModule',
    data: new RouteData('Языки',  'font')
  }
];
