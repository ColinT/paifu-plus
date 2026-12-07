import { inject, Injectable } from '@angular/core';
import { toObservable, toSignal } from '@angular/core/rxjs-interop';
import type { User } from '@angular/fire/auth';
import { catchError, from, of, switchMap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthenticationService } from './authentication.service';
import { fetchUserRecordDisplayName } from './fetch-user-record-display-name';

/** Firestore `users` profile fields for the signed-in Firebase user. */
@Injectable({ providedIn: 'root' })
export class UserRecordService {
  private readonly authentication = inject(AuthenticationService);

  readonly displayName = toSignal(
    toObservable(this.authentication.user).pipe(
      switchMap((signedInUser) => {
        if (!signedInUser) {
          return of(null as string | null);
        }
        return from(loadUserRecordDisplayName(signedInUser)).pipe(
          catchError(() => of(null as string | null)),
        );
      }),
    ),
    { initialValue: null as string | null },
  );
}

async function loadUserRecordDisplayName(signedInUser: User): Promise<string> {
  const idToken = await signedInUser.getIdToken();
  return fetchUserRecordDisplayName(environment.authExchangeBaseUrl, idToken);
}
