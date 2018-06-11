import {NgModule} from '@angular/core';
import {RouterModule, Routes} from '@angular/router';
import {StubComponent} from './shared/stub/stub.component';
import {DashboardComponent} from './dashboard/dashboard.component';
import {LeadsModule} from './leads/leads.module';

const routes: Routes = [
    {
        path: '',
        component: DashboardComponent,
        pathMatch: 'full'
    },
    {
        path: 'leads',
        loadChildren: './leads/leads.module#LeadsModule',
    },
    {
        path: 'users',
        loadChildren: './users/users.module#UsersModule',
    },
    {
        path: 'students',
        loadChildren: './students/students.module#StudentsModule',
    },
    {
        path: 'groups',
        loadChildren: './groups/groups.module#GroupsModule',
    },
    {
        path: 'teachers',
        loadChildren: './teachers/teachers.module#TeachersModule',
    },
    {
        path: 'langs',
        loadChildren: './langs/langs.module#LangsModule',
    },
    {
        path: '*',
        redirectTo: '',
        pathMatch: 'full'
    }
];

@NgModule({
    imports: [RouterModule.forRoot(routes)],
    exports: [RouterModule]
})
export class AppRoutingModule {
}
