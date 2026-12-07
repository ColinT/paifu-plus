export class AuthProviderLinkNotFoundError extends Error {
  constructor(readonly slug: string) {
    super(`Firestore auth provider link not found for slug ${slug}`);
    this.name = 'AuthProviderLinkNotFoundError';
  }
}
