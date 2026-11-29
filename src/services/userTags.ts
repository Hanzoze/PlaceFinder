import { collectionGroup, deleteDoc, doc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import { db, ensureSignedIn } from './firebase';
import { USER_TAGS } from '../utils/tags';

export type UserTagDoc = { placeId: string; uid: string; tags: string[] };

export function subscribeUserTags(onChange: (docs: UserTagDoc[]) => void, onError: (e: Error) => void) {
  return onSnapshot(
    collectionGroup(db, 'userTags'),
    snap => onChange(snap.docs.map(d => ({
      placeId: d.ref.parent.parent?.id ?? '',
      uid: d.id,
      tags: ((d.data().tags as string[] | undefined) ?? []).filter(t => USER_TAGS.includes(t)),
    }))),
    onError,
  );
}

export async function setMyPlaceTags(placeId: string, tags: string[]): Promise<void> {
  const uid = await ensureSignedIn();
  const ref = doc(db, 'places', placeId, 'userTags', uid);
  const clean = [...new Set(tags)].filter(t => USER_TAGS.includes(t));
  if (clean.length === 0) return deleteDoc(ref);
  return setDoc(ref, { tags: clean, updatedAt: serverTimestamp() });
}
