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
    data: { 'name': 'Статистика', 'icon': 'bar-chart', 'description': 'Графики статистики' }
  },
  {
    path: 'users',
    loadChildren: './users/users.module#UsersModule',
    data: { 'name': 'Пользователи', 'icon': 'user', 'description': 'Администраторы и менеджеры системы' }
  },
  {
    path: 'students',
    loadChildren: './students/students.module#StudentsModule',
    data: { 'name': 'Ученики', 'icon': 'group', 'description': null }
  },
  {
    path: 'leads',
    loadChildren: './leads/leads.module#LeadsModule',
    data: { 'name': 'Лиды', 'icon': 'paper-plane', 'description': 'Возможные ученики' }
  },
  {
    path: 'groups',
    loadChildren: './groups/groups.module#GroupsModule',
    data: { 'name': 'Группы', 'icon': 'university', 'description': 'Учебные группы' }
  },
  {
    path: 'courses',
    loadChildren: './courses/courses.module#CoursesModule',
    data: { 'name': 'Курсы', 'icon': 'puzzle-piece', 'description': 'Доп.занятия для разных языков' }
  },
  {
    path: 'teachers',
    loadChildren: './teachers/teachers.module#TeachersModule',
    data: { 'name': 'Педагоги', 'icon': 'graduation-cap', 'description': null }
  },
  {
    path: 'langs',
    loadChildren: './langs/langs.module#LangsModule',
    data: { 'name': 'Языки', 'icon': 'font', 'description': null }
  }
];
