import { Routes } from '@angular/router';
import { authenticationGuard } from './core/authentication.guard';
import { AuthCallbackPageComponent } from './pages/auth-callback-page.component';
import { HomePageComponent } from './pages/home-page.component';
import { LobbyPageComponent } from './pages/lobby-page.component';
import { TablePageComponent } from './pages/table-page.component';
import { LoginPageComponent } from './pages/login-page.component';

export const routes: Routes = [
  { path: '', component: HomePageComponent },
  { path: 'login', component: LoginPageComponent },
  { path: 'auth/callback/:providerId', component: AuthCallbackPageComponent },
  { path: 'lobby', component: LobbyPageComponent, canActivate: [authenticationGuard] },
  { path: 'table/:roomId', component: TablePageComponent, canActivate: [authenticationGuard] },
  { path: '**', redirectTo: '' },
];
