import { inject } from '@angular/core';
import { Auth as FirebaseAuthentication, user } from '@angular/fire/auth';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';

/** Requires an active Firebase session (established via server OAuth exchange). */
export const authenticationGuard: CanActivateFn = () => {
  const firebaseAuthentication = inject(FirebaseAuthentication, { optional: true });
  const router = inject(Router);
  if (!firebaseAuthentication) {
    return router.createUrlTree(['/login']);
  }
  return user(firebaseAuthentication).pipe(
    take(1),
    map((signedInUser) => (signedInUser ? true : router.createUrlTree(['/login']))),
  );
};
