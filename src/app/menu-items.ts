export class RouteData {
  icon: string;
  constructor(public name, public description = null) {
  }
}

export class MenuItem extends RouteData {

  options: { exact: boolean };

  constructor(public link: string,
              public name: string,
              public icon: string,
              public loadChildren: string,
              public description: string = null,
              public exact: boolean = false) {
    super(name, description);
    this.options = { exact };
  }
}

export const MENU_ITEMS: MenuItem[] = [
  new MenuItem(
    '',
    'Статистика',
    'bar-chart',
    null,
    'Графики статистики',
    true),

  new MenuItem(
    'users',
    'Пользователи',
    'user',
    './users/users.module#UsersModule',
    'Администраторы и менеджеры системы'),

  new MenuItem(
    'students',
    'Ученики',
    'group',
    './students/students.module#StudentsModule'
    ),

  new MenuItem(
    'leads',
    'Лиды',
    'paper-plane',
    './leads/leads.module#LeadsModule',
    'Возможные ученики'),

  new MenuItem(
    'groups',
    'Группы',
    'pencil-square-o',
    './groups/groups.module#GroupsModule',
    'Учебные группы'),

  new MenuItem(
    'courses',
    'Курсы',
    'pencil-square-o',
    './courses/courses.module#CoursesModule',
    'Доп.занятия для разных языков'),

  new MenuItem(
    'teachers',
    'Педагоги',
    'graduation-cap',
    './teachers/teachers.module#TeachersModule',),

  new MenuItem(
    'langs',
    'Языки',
    'font',
    './langs/langs.module#LangsModule'),
];
