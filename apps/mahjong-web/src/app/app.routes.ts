import { Routes } from '@angular/router';
import { authenticationGuard } from './core/authentication.guard';
import { AuthCallbackPageComponent } from './pages/auth-callback-page.component';
import { HomePageComponent } from './pages/home-page.component';
import { ensureRoomSessionResolver } from './core/ensure-room-session.resolver';
import { PlayerPlayCanvasRouteAnchorComponent } from './pages/player-play-canvas-route-anchor.component';
import { PlayerPlayCanvasShellComponent } from './pages/player-play-canvas-shell.component';
import { TablePageComponent } from './pages/table-page.component';
import { LoginPageComponent } from './pages/login-page.component';

export const routes: Routes = [
  { path: '', component: HomePageComponent, pathMatch: 'full' },
  { path: 'login', component: LoginPageComponent },
  { path: 'auth/callback/:providerId', component: AuthCallbackPageComponent },
  {
    path: '',
    component: PlayerPlayCanvasShellComponent,
    canActivate: [authenticationGuard],
    children: [
      { path: 'lobby', component: PlayerPlayCanvasRouteAnchorComponent },
      {
        path: 'room/:roomId',
        component: PlayerPlayCanvasRouteAnchorComponent,
        resolve: { roomSession: ensureRoomSessionResolver },
      },
    ],
  },
  {
    path: 'room/:roomId/table',
    component: TablePageComponent,
    canActivate: [authenticationGuard],
    resolve: { roomSession: ensureRoomSessionResolver },
  },
  { path: '**', redirectTo: '' },
];
