import { InjectionToken } from '@angular/core';
import type { AuthenticationProvider } from './authentication-provider';

export const AUTHENTICATION_PROVIDERS = new InjectionToken<AuthenticationProvider[]>(
  'AUTHENTICATION_PROVIDERS',
);
