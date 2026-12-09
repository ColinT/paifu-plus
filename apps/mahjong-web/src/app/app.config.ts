import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { FirebaseApp, initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { provideRouter } from '@angular/router';
import { isFirebaseConfigured } from '../environments/firebase';
import { environment } from '../environments/environment';
import { AUTHENTICATION_PROVIDERS } from './core/authentication/authentication-providers.token';
import { GoogleAuthenticationProvider } from './core/authentication/google-authentication.provider';
import { TwitchAuthenticationProvider } from './core/authentication/twitch-authentication.provider';
import { routes } from './app.routes';

const firebaseProviders = isFirebaseConfigured
  ? [
      provideFirebaseApp(() => initializeApp(environment.firebase)),
      provideAuth(() => getAuth(inject(FirebaseApp))),
    ]
  : [];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    GoogleAuthenticationProvider,
    TwitchAuthenticationProvider,
    {
      provide: AUTHENTICATION_PROVIDERS,
      useFactory: () => [
        inject(TwitchAuthenticationProvider),
        inject(GoogleAuthenticationProvider),
      ],
    },
    ...firebaseProviders,
  ],
};
