/// <reference types="vite/client" />

// Only the separate static build can select demo mode.
export const isDemo = import.meta.env?.MODE === 'demo';
export const demoStorageKey = 'vectr_demo_v1';

// Some embedded browsers block session storage. Keep those sessions usable until reload.
function tabStorage(): Pick<Storage, 'getItem' | 'setItem' | 'removeItem'> {
  try {
    sessionStorage.getItem(demoStorageKey);
    return sessionStorage;
  } catch {
    const values = new Map<string, string>();
    return {
      getItem: key => values.get(key) ?? null,
      setItem: (key, value) => { values.set(key, value); },
      removeItem: key => { values.delete(key); }
    };
  }
}

export const demoStorage = isDemo ? tabStorage() : undefined;

export function readPreference(key: string) {
  return isDemo ? demoStorage.getItem('demo_' + key) : localStorage.getItem(key);
}

export function savePreference(key: string, value: string) {
  if (isDemo) demoStorage.setItem('demo_' + key, value);
  else localStorage.setItem(key, value);
}
