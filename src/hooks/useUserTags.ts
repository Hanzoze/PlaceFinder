import { useEffect, useMemo, useState } from 'react';
import { subscribeUserTags, UserTagDoc } from '../services/userTags';
import { firestoreErrorMessage } from '../utils/errors';

export type TagCounts = Record<string, Record<string, number>>;

export function useUserTags(myUid: string | null) {
  const [docs, setDocs] = useState<UserTagDoc[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => subscribeUserTags(
    d => { setDocs(d); setError(null); },
    e => setError(firestoreErrorMessage(e, {}, 'Nie udało się pobrać tagów od użytkowników.')),
  ), []);

  const counts = useMemo(() => {
    const result: TagCounts = {};
    for (const d of docs) {
      const place = (result[d.placeId] ??= {});
      for (const t of d.tags) place[t] = (place[t] ?? 0) + 1;
    }
    return result;
  }, [docs]);

  const mine = useMemo(() => {
    const result: Record<string, string[]> = {};
    if (!myUid) return result;
    for (const d of docs) if (d.uid === myUid) result[d.placeId] = d.tags;
    return result;
  }, [docs, myUid]);

  return { counts, mine, error };
}
