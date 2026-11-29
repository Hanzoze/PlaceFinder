import { createContext, ReactNode, useContext, useMemo } from 'react';
import { useNearbyPlaces } from '../hooks/useNearbyPlaces';
import { TagCounts, useUserTags } from '../hooks/useUserTags';
import { useAuth } from './AuthContext';
import { Place } from '../types/place';
import { USER_TAG_THRESHOLD } from '../utils/tags';

type PlacesState = ReturnType<typeof useNearbyPlaces> & {
  userTagCounts: TagCounts;
  myTags: Record<string, string[]>;
  userTagsError: string | null;
  canTag: boolean;
};

const PlacesContext = createContext<PlacesState | null>(null);

function withUserTags(places: Place[], counts: TagCounts): Place[] {
  return places.map(p => {
    const placeCounts = counts[p.id];
    if (!placeCounts) return p;
    const base = p.tags ?? [];
    const confirmed = Object.keys(placeCounts).filter(t => placeCounts[t] >= USER_TAG_THRESHOLD && !base.includes(t));
    if (confirmed.length === 0) return p;
    return { ...p, tags: [...base, ...confirmed], userTags: confirmed };
  });
}

export function PlacesProvider({ children }: { children: ReactNode }) {
  const nearby = useNearbyPlaces();
  const { user } = useAuth();
  const canTag = !!user && !user.isDemo;
  const { counts, mine, error } = useUserTags(canTag ? user.uid : null);

  const places = useMemo(() => withUserTags(nearby.places, counts), [nearby.places, counts]);

  const value: PlacesState = { ...nearby, places, userTagCounts: counts, myTags: mine, userTagsError: error, canTag };
  return <PlacesContext.Provider value={value}>{children}</PlacesContext.Provider>;
}

export function usePlaces(): PlacesState {
  const ctx = useContext(PlacesContext);
  if (!ctx) throw new Error('usePlaces musi być użyty wewnątrz PlacesProvider');
  return ctx;
}
