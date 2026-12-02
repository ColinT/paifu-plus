import { Routes } from '@angular/router';
import { authenticationGuard } from './core/authentication.guard';
import { AuthCallbackPage } from './pages/auth-callback';
import { HomePage } from './pages/home';
import { LobbyPage } from './pages/lobby';
import { LoginPage } from './pages/login';

export const routes: Routes = [
  { path: '', component: HomePage },
  { path: 'login', component: LoginPage },
  { path: 'auth/callback/:providerId', component: AuthCallbackPage },
  { path: 'lobby', component: LobbyPage, canActivate: [authenticationGuard] },
  { path: '**', redirectTo: '' },
];
