import User from '../models/User.js';
import { config } from '../config/config.js';
import { HttpError } from '../errors/HttpError.js';
import { issueToken, toPublicUser } from './authService.js';

export const verifyGoogleIdToken = async (
  credential,
  { clientId = config.googleClientId, fetchImpl = fetch } = {}
) => {
  if (!clientId) {
    throw new HttpError(
      503,
      'Google Sign-In no está configurado en el servidor. Define GOOGLE_CLIENT_ID.',
      { expose: true }
    );
  }

  const response = await fetchImpl(
    `https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)}`
  );
  if (!response.ok) {
    throw new HttpError(401, 'La cuenta de Google no pudo verificarse.');
  }

  const profile = await response.json();
  const validIssuer = ['accounts.google.com', 'https://accounts.google.com'].includes(profile.iss);
  const verifiedEmail = profile.email_verified === true || profile.email_verified === 'true';
  if (profile.aud !== clientId || !validIssuer || !profile.sub || !profile.email || !verifiedEmail) {
    throw new HttpError(401, 'La cuenta de Google no es válida o no tiene un correo verificado.');
  }

  return {
    sub: profile.sub,
    email: String(profile.email).trim().toLowerCase(),
    name: profile.name?.trim() || String(profile.email).split('@')[0],
    emailVerified: true
  };
};

export const googleLoginService = async (
  credential,
  {
    verifyToken = verifyGoogleIdToken,
    userModel = User,
    googleClientId = config.googleClientId
  } = {}
) => {
  const profile = await verifyToken(credential, { clientId: googleClientId });
  if (!profile?.sub || !profile.email || !profile.emailVerified) {
    throw new HttpError(401, 'La cuenta de Google no es válida o no tiene un correo verificado.');
  }

  const email = profile.email.trim().toLowerCase();
  let user = await userModel.findOne({ googleId: profile.sub });
  if (!user) {
    user = await userModel.findOne({ email });
    if (user) {
      if (user.googleId && user.googleId !== profile.sub) {
        throw new HttpError(409, 'Este correo ya está vinculado a otra cuenta de Google.');
      }
      user.googleId = profile.sub;
      user.emailVerified = true;
      if (!user.name && profile.name) user.name = profile.name;
      await user.save();
    }
  }

  if (!user) {
    user = new userModel({
      name: profile.name || email.split('@')[0],
      email,
      googleId: profile.sub,
      emailVerified: true,
      role: 'user'
    });
    await user.save();
  }

  return {
    token: issueToken(user),
    user: toPublicUser(user)
  };
};
