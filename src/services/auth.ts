// Logowanie przez Google -> Firebase Auth.
// Bez EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID działa tryb demo (fałszywy użytkownik),
// żeby aplikacja ruszała w Expo Go, zanim skonfigurujemy Firebase i dev build.
// Moduły natywne ładujemy dynamicznie: import na górze pliku wywaliłby Expo Go.

export type AuthUser = {
  uid: string;
  name: string;
  email: string;
  photoURL: string | null;
  isDemo: boolean;
};

export const WEB_CLIENT_ID = process.env.EXPO_PUBLIC_GOOGLE_WEB_CLIENT_ID;
export const DEMO_MODE = !WEB_CLIENT_ID;

export const DEMO_USER: AuthUser = {
  uid: 'demo',
  name: 'Student PWr (demo)',
  email: 'student@student.pwr.edu.pl',
  photoURL: null,
  isDemo: true,
};

let configured = false;

export class AuthError extends Error {}

async function google() {
  const lib = await import('@react-native-google-signin/google-signin');
  if (!configured) {
    lib.GoogleSignin.configure({ webClientId: WEB_CLIENT_ID });
    configured = true;
  }
  return lib;
}

const FIREBASE_AUTH_MESSAGES: Record<string, string> = {
  'auth/network-request-failed': 'Brak połączenia z internetem. Sprawdź sieć i spróbuj ponownie.',
  'auth/too-many-requests': 'Zbyt wiele prób logowania. Spróbuj ponownie później.',
  'auth/user-disabled': 'To konto zostało zablokowane.',
  'auth/invalid-credential': 'Nie udało się zweryfikować konta Google. Spróbuj ponownie.',
};

function authErrorMessage(e: unknown, codes: { IN_PROGRESS: string; PLAY_SERVICES_NOT_AVAILABLE: string }): string {
  const code = (e as { code?: string })?.code;
  if (code === codes.IN_PROGRESS) return 'Logowanie jest już w toku.';
  if (code === codes.PLAY_SERVICES_NOT_AVAILABLE) return 'Usługi Google Play są niedostępne lub wymagają aktualizacji.';
  if (code === '7' || code === 'NETWORK_ERROR') return FIREBASE_AUTH_MESSAGES['auth/network-request-failed'];
  return (code && FIREBASE_AUTH_MESSAGES[code]) ?? 'Nie udało się zalogować. Spróbuj ponownie.';
}

async function firebaseAuth() {
  const authLib = await import('firebase/auth');
  const { auth } = await import('./firebaseAuth');
  return { ...authLib, auth };
}

type FbUser = { uid: string; displayName: string | null; email: string | null; photoURL: string | null; isAnonymous: boolean };

function toAuthUser(u: FbUser): AuthUser {
  return { uid: u.uid, name: u.displayName ?? 'Użytkownik', email: u.email ?? '', photoURL: u.photoURL, isDemo: false };
}

/** Subskrypcja zmian sesji. Zwraca funkcję odpinającą. */
export function subscribeAuth(cb: (u: AuthUser | null) => void): () => void {
  if (DEMO_MODE) {
    cb(null);
    return () => {};
  }
  let unsub = () => {};
  let cancelled = false;
  firebaseAuth().then(({ auth, onAuthStateChanged }) => {
    if (cancelled) return;
    // Konto anonimowe (z ensureSignedIn w groups) nie liczy się jako zalogowany użytkownik
    unsub = onAuthStateChanged(auth, u => cb(u && !u.isAnonymous ? toAuthUser(u) : null));
  });
  return () => { cancelled = true; unsub(); };
}

/** Zwraca użytkownika albo null, gdy anulowano. W trybie realnym stan i tak przyjdzie z subscribeAuth. */
export async function signInWithGoogle(): Promise<AuthUser | null> {
  if (DEMO_MODE) return DEMO_USER;
  const { GoogleSignin, statusCodes, isCancelledResponse } = await google();
  try {
    await GoogleSignin.hasPlayServices({ showPlayServicesUpdateDialog: true });
    const res = await GoogleSignin.signIn();
    if (isCancelledResponse(res)) return null;
    const idToken = res.data?.idToken;
    if (!idToken) throw new AuthError('Nie udało się pobrać danych konta Google. Spróbuj ponownie.');
    const { auth, GoogleAuthProvider, signInWithCredential } = await firebaseAuth();
    const cred = await signInWithCredential(auth, GoogleAuthProvider.credential(idToken));
    return toAuthUser(cred.user);
  } catch (e) {
    if (e instanceof AuthError) throw e;
    if ((e as { code?: string })?.code === statusCodes.SIGN_IN_CANCELLED) return null;
    throw new AuthError(authErrorMessage(e, statusCodes));
  }
}

export async function signOutUser(): Promise<void> {
  if (DEMO_MODE) return;
  const { GoogleSignin } = await google();
  const { auth, signOut } = await firebaseAuth();
  await GoogleSignin.signOut();
  await signOut(auth);
}
