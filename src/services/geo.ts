import * as Location from 'expo-location';

export type Coords = { latitude: number; longitude: number };

export type LocationStatus = 'ok' | 'denied' | 'blocked' | 'disabled' | 'unavailable' | 'far';

export type UserLocation = { coords: Coords; status: LocationStatus };

export const PWR_CAMPUS: Coords = { latitude: 51.1079, longitude: 17.0614 };

const POSITION_TIMEOUT_MS = 10000;
const FAR_FROM_CAMPUS_KM = 30;

function withTimeout<T>(promise: Promise<T>, ms: number): Promise<T> {
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => reject(new Error('timeout')), ms);
    promise.then(
      v => { clearTimeout(timer); resolve(v); },
      e => { clearTimeout(timer); reject(e); },
    );
  });
}

export async function getUserLocation(askPermission = true): Promise<UserLocation> {
  const fallback = (status: LocationStatus): UserLocation => ({ coords: PWR_CAMPUS, status });
  try {
    const { status, canAskAgain } = askPermission
      ? await Location.requestForegroundPermissionsAsync()
      : await Location.getForegroundPermissionsAsync();
    if (status !== 'granted') return fallback(canAskAgain ? 'denied' : 'blocked');
    if (!(await Location.hasServicesEnabledAsync())) return fallback('disabled');

    const pos = await withTimeout(
      Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced }),
      POSITION_TIMEOUT_MS,
    ).catch(() => Location.getLastKnownPositionAsync());
    if (!pos) return fallback('unavailable');

    const coords = { latitude: pos.coords.latitude, longitude: pos.coords.longitude };
    return { coords, status: distanceKm(coords, PWR_CAMPUS) > FAR_FROM_CAMPUS_KM ? 'far' : 'ok' };
  } catch {
    return fallback('unavailable');
  }
}

export function distanceKm(a: Coords, b: Coords): number {
  const R = 6371;
  const toRad = (d: number) => (d * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}

export function walkMinutes(km: number): number {
  return Math.round(km * 12);
}
