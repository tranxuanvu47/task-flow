import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { Login } from './features/auth/login/login';
import { Register } from './features/auth/register/register';
import { BoardList } from './features/board/board-list/board-list';
import { BoardDetail } from './features/board/board-detail/board-detail';
import { UserManagement } from './features/admin/user-management/user-management';
import { Dashboard } from './features/dashboard/dashboard';
import { TaskDetail } from './features/task-detail/task-detail';
import { ShareView } from './features/share-view/share-view';
import { authGuard } from './core/guards/auth-guard';

const routes: Routes = [
  { path: 'login', component: Login },
  { path: 'register', component: Register },
  { path: 'boards', component: BoardList, canActivate: [authGuard] },
  { path: 'boards/:id', component: BoardDetail, canActivate: [authGuard] },
  { path: 'board/:boardId/task/:taskId', component: TaskDetail, canActivate: [authGuard] },
  { path: 'dashboard', component: Dashboard, canActivate: [authGuard] },
  { path: 'admin', component: UserManagement, canActivate: [authGuard] },
  { path: 'share/:token', component: ShareView },
  { path: '', redirectTo: '/boards', pathMatch: 'full' },
  { path: '**', redirectTo: '/boards' }
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule]
})
export class AppRoutingModule { }
