import { createRemoteJWKSet, jwtVerify, type JWTVerifyGetKey } from 'jose';
import { HttpError, type GoogleProfile } from './context.ts';

export function createGoogleVerifier(
  clientId: string,
  keys: JWTVerifyGetKey = createRemoteJWKSet(new URL('https://www.googleapis.com/oauth2/v3/certs'))
) {
  return async (credential: string): Promise<GoogleProfile> => {
    try {
      const { payload } = await jwtVerify(credential, keys, {
        audience: clientId,
        issuer: ['https://accounts.google.com', 'accounts.google.com'],
        algorithms: ['RS256'],
      });
      if (!payload.sub || typeof payload.email !== 'string' || payload.email_verified !== true) {
        throw new Error('Google did not confirm this email address.');
      }
      const name = typeof payload.name === 'string' && payload.name ? payload.name : payload.email;
      return { sub: payload.sub, email: payload.email.toLowerCase(), name };
    } catch (error) {
      console.warn('[google] sign-in rejected:', error instanceof Error ? error.message : error);
      throw new HttpError(401, 'Google sign-in could not be confirmed. Please try again.');
    }
  };
}
