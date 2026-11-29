import { collection, getDocs } from 'firebase/firestore';
import { Place } from '../types/place';
import { db } from './firebase';
import { firestoreErrorMessage } from '../utils/errors';

// Lokale wgrywa `npm run seed` z data/places.csv
export async function fetchPlaces(): Promise<Place[]> {
  const snap = await getDocs(collection(db, 'places'));
  return snap.docs.map(d => ({ ...(d.data() as Omit<Place, 'id'>), id: d.id }));
}

export function placesErrorMessage(e: unknown): string {
  return firestoreErrorMessage(
    e,
    { 'permission-denied': 'Brak dostępu do listy lokali.' },
    'Nie udało się pobrać lokali. Spróbuj ponownie.',
  );
}
