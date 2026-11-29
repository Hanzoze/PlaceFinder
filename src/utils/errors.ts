import { FirestoreError } from 'firebase/firestore';

const FIRESTORE_MESSAGES: Record<string, string> = {
  unavailable: 'Brak połączenia z internetem. Sprawdź sieć i spróbuj ponownie.',
  'deadline-exceeded': 'Serwer nie odpowiada. Spróbuj ponownie za chwilę.',
  'resource-exhausted': 'Przekroczono limit zapytań. Spróbuj ponownie później.',
  unauthenticated: 'Sesja wygasła. Zaloguj się ponownie.',
  'permission-denied': 'Brak dostępu do danych.',
};

export const GENERIC_ERROR = 'Coś poszło nie tak. Spróbuj ponownie.';

export function firestoreErrorMessage(
  e: unknown,
  overrides: Record<string, string> = {},
  fallback: string = GENERIC_ERROR,
): string {
  const code = (e as FirestoreError)?.code;
  if (code) return overrides[code] ?? FIRESTORE_MESSAGES[code] ?? fallback;
  return fallback;
}
