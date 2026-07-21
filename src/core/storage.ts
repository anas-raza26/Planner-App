import AsyncStorage from "@react-native-async-storage/async-storage";

/* ------------------------------------------------------------------ *
 *  Storage wrapper — this is the main thing that's actually different
 *  from the web app.
 *
 *  Web version (synchronous):
 *    localStorage.setItem(key, JSON.stringify(value));
 *    const value = JSON.parse(localStorage.getItem(key));
 *
 *  Native version (asynchronous — everything returns a Promise):
 *    await setJSON(key, value);
 *    const value = await getJSON(key);
 *
 *  Every place the web app's core logic called localStorage directly,
 *  the mobile version will call one of these functions instead, with
 *  an `await` in front of it. The JSON shape you store/read is
 *  identical — only the sync-vs-async mechanics changed.
 * ------------------------------------------------------------------ */

export async function getJSON<T>(key: string): Promise<T | null> {
  try {
    const raw = await AsyncStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export async function setJSON<T>(key: string, value: T): Promise<void> {
  try {
    await AsyncStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn("Storage write failed for key:", key, err);
  }
}

export async function removeItem(key: string): Promise<void> {
  try {
    await AsyncStorage.removeItem(key);
  } catch (err) {
    console.warn("Storage remove failed for key:", key, err);
  }
}

/**
 * Web's localStorage lets you loop `for (let i = 0; i < localStorage.length; i++)`
 * to find every key with a given prefix (used for "every saved day this
 * month", "every study topic ever logged", etc). AsyncStorage's equivalent
 * is getAllKeys() + a filter, wrapped here so the rest of the app never
 * has to think about the difference.
 */
export async function getKeysWithPrefix(prefix: string): Promise<string[]> {
  try {
    const allKeys = await AsyncStorage.getAllKeys();
    return allKeys.filter((k) => k.startsWith(prefix));
  } catch (err) {
    console.warn("Storage getAllKeys failed", err);
    return [];
  }
}

/** Fetch + parse JSON for every key with a given prefix in one batched call.
 *  NOTE: this scans EVERY key AsyncStorage has (via getAllKeys()) before
 *  filtering — fine occasionally, but gets slower as your total stored
 *  data grows, regardless of how much of it is actually relevant. Prefer
 *  getManyJSON() below when you already know which keys you want (e.g.
 *  from an index), since it skips the full-keyspace scan entirely. */
export async function getAllJSONWithPrefix<T>(prefix: string): Promise<{ key: string; value: T }[]> {
  const keys = await getKeysWithPrefix(prefix);
  if (keys.length === 0) return [];
  try {
    const pairs = await AsyncStorage.multiGet(keys);
    const results: { key: string; value: T }[] = [];
    for (const [key, raw] of pairs) {
      if (!raw) continue;
      try {
        results.push({ key, value: JSON.parse(raw) as T });
      } catch {
        // skip malformed entries
      }
    }
    return results;
  } catch (err) {
    console.warn("Storage multiGet failed", err);
    return [];
  }
}

/** Fetch + parse JSON for a KNOWN list of keys — no getAllKeys() scan.
 *  Use this whenever you already know which keys you need (typically
 *  from a small index array), instead of getAllJSONWithPrefix(). */
export async function getManyJSON<T>(keys: string[]): Promise<{ key: string; value: T }[]> {
  if (keys.length === 0) return [];
  try {
    const pairs = await AsyncStorage.multiGet(keys);
    const results: { key: string; value: T }[] = [];
    for (const [key, raw] of pairs) {
      if (!raw) continue;
      try {
        results.push({ key, value: JSON.parse(raw) as T });
      } catch {
        // skip malformed entries
      }
    }
    return results;
  } catch (err) {
    console.warn("Storage multiGet failed", err);
    return [];
  }
}