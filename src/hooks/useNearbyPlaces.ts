import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AppState } from 'react-native';
import { Place } from '../types/place';
import { fetchPlaces, placesErrorMessage } from '../services/places';
import { Coords, distanceKm, getUserLocation, UserLocation } from '../services/geo';

function withDistances(places: Place[], me: Coords): Place[] {
  return places
    .map(p => ({ ...p, distanceKm: distanceKm(me, p) }))
    .sort((a, b) => a.distanceKm - b.distanceKm);
}

export function useNearbyPlaces() {
  const [rawPlaces, setRawPlaces] = useState<Place[]>([]);
  const [userLocation, setUserLocation] = useState<UserLocation | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const statusRef = useRef<UserLocation['status'] | null>(null);

  // setState tylko w callbackach .then/.catch, żeby dało się to wołać w useEffect (react-hooks/set-state-in-effect)
  const fetchAll = useCallback(() =>
    Promise.all([getUserLocation(), fetchPlaces()])
      .then(([loc, result]) => {
        setUserLocation(loc);
        setRawPlaces(result);
      })
      .catch(e => setError(placesErrorMessage(e)))
      .finally(() => setLoading(false)),
  []);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    return fetchAll();
  }, [fetchAll]);

  const refreshLocation = useCallback((askPermission = true) =>
    getUserLocation(askPermission).then(setUserLocation),
  []);

  useEffect(() => { fetchAll(); }, [fetchAll]);

  useEffect(() => { statusRef.current = userLocation?.status ?? null; }, [userLocation]);

  useEffect(() => {
    const sub = AppState.addEventListener('change', state => {
      const status = statusRef.current;
      if (state === 'active' && status && status !== 'ok' && status !== 'far') refreshLocation(false);
    });
    return () => sub.remove();
  }, [refreshLocation]);

  const places = useMemo(
    () => (userLocation ? withDistances(rawPlaces, userLocation.coords) : rawPlaces),
    [rawPlaces, userLocation],
  );

  return {
    places,
    location: userLocation?.coords ?? null,
    locationStatus: userLocation?.status ?? null,
    loading,
    error,
    reload,
    refreshLocation,
  };
}
