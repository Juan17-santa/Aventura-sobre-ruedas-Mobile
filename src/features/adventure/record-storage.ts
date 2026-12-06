import AsyncStorage from '@react-native-async-storage/async-storage';

const key = 'aventuras.adventure-distance-record';
let pending: Promise<unknown> = Promise.resolve();

export type PersonalRecord = {
  distance: number;
  coins: number | null;
};

function isWholeNumber(value: unknown): value is number {
  return typeof value === 'number' && Number.isSafeInteger(value) && value >= 0;
}

async function loadRecord(): Promise<PersonalRecord | null> {
  const stored = await AsyncStorage.getItem(key);
  if (stored === null) return null;

  const legacyDistance = Number(stored);
  if (isWholeNumber(legacyDistance) && legacyDistance > 0) {
    return { distance: legacyDistance, coins: null };
  }

  try {
    const value: unknown = JSON.parse(stored);
    if (value && typeof value === 'object' && 'distance' in value &&
        isWholeNumber(value.distance) && value.distance > 0) {
      const coins = 'coins' in value && isWholeNumber(value.coins) ? value.coins : null;
      return { distance: value.distance, coins };
    }
  } catch {
    return null;
  }
  return null;
}

export function readRecord() {
  return pending.then(loadRecord);
}

export function saveRecord(record: PersonalRecord) {
  const next = readRecord().then(async (previous) => {
    if (record.distance <= (previous?.distance ?? 0)) return previous;
    await AsyncStorage.setItem(key, JSON.stringify(record));
    return record;
  });
  pending = next.catch(() => undefined);
  return next;
}
