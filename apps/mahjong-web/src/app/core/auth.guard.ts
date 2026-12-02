import { inject } from '@angular/core';
import { Auth, user } from '@angular/fire/auth';
import { CanActivateFn, Router } from '@angular/router';
import { map, take } from 'rxjs';

export const authGuard: CanActivateFn = () => {
  const auth = inject(Auth, { optional: true });
  const router = inject(Router);
  if (!auth) {
    return router.createUrlTree(['/login']);
  }
  return user(auth).pipe(
    take(1),
    map((u) => (u ? true : router.createUrlTree(['/login']))),
  );
};
