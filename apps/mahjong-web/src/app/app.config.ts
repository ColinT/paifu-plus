import { ApplicationConfig, inject, provideBrowserGlobalErrorListeners } from '@angular/core';
import { provideHttpClient } from '@angular/common/http';
import { initializeApp, provideFirebaseApp } from '@angular/fire/app';
import { getAuth, provideAuth } from '@angular/fire/auth';
import { getFirestore, provideFirestore } from '@angular/fire/firestore';
import { connectFunctionsEmulator, getFunctions, provideFunctions } from '@angular/fire/functions';
import { provideRouter } from '@angular/router';
import { isFirebaseConfigured } from '../environments/firebase';
import { environment } from '../environments/environment';
import { AUTHENTICATION_PROVIDERS } from './core/authentication/authentication-providers.token';
import { GoogleAuthenticationProvider } from './core/authentication/google-authentication.provider';
import { routes } from './app.routes';

const firebaseProviders = isFirebaseConfigured
  ? [
      provideFirebaseApp(() => initializeApp(environment.firebase)),
      provideAuth(() => getAuth()),
      provideFirestore(() => getFirestore()),
      provideFunctions(() => {
        const functions = getFunctions();
        if (environment.useFunctionsEmulator && environment.functionsEmulatorHost) {
          const [host, portString] = environment.functionsEmulatorHost.split(':');
          const port = Number(portString ?? '5001');
          connectFunctionsEmulator(functions, host, port);
        }
        return functions;
      }),
    ]
  : [];

export const appConfig: ApplicationConfig = {
  providers: [
    provideBrowserGlobalErrorListeners(),
    provideHttpClient(),
    provideRouter(routes),
    GoogleAuthenticationProvider,
    {
      provide: AUTHENTICATION_PROVIDERS,
      useFactory: () => [inject(GoogleAuthenticationProvider)],
    },
    ...firebaseProviders,
  ],
};
