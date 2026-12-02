import { Routes } from '@angular/router';
import { authenticationGuard } from './core/authentication.guard';
import { HomePage } from './pages/home';
import { LobbyPage } from './pages/lobby';
import { LoginPage } from './pages/login';

export const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'login', component: LoginPage },
  { path: 'lobby', component: LobbyPage, canActivate: [authenticationGuard] },
  { path: '**', redirectTo: '' },
];
