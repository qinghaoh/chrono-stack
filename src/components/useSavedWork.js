import { useEffect, useEffectEvent, useRef } from 'react';
import { browserStorage, tabStorage } from '../utils/storage';
import { isFromLink, serializeWork } from '../utils/work';

const KEY = 'meanwhile-work'; // other sites at the same address share the storage
const SAVE_DELAY = 400; // ms without changes

/**
 * The work as saved by the last page, or null. The one of the tab comes first, so that tabs
 * with different charts can be reloaded. A new tab starts with the latest.
 */
export const loadWork = () => tabStorage.get(KEY) ?? browserStorage.get(KEY);

/**
 * Save the work in this browser shortly after each change, and at the latest when the page is left.
 * A chart from a link stays in its tab, so that looking at it never replaces the user's own one.
 * @param {import('../utils/work').Work} work
 */
export function useSavedWork(work) {
  const savedRef = useRef(null);

  // Only changes are saved, so a page that is just open never replaces the work of another one
  const save = useEffectEvent(() => {
    const json = serializeWork(work);
    if (json === savedRef.current) return;
    if (savedRef.current !== null) {
      tabStorage.set(KEY, json);
      if (!isFromLink(work)) browserStorage.set(KEY, json);
    }
    savedRef.current = json;
  });

  useEffect(() => {
    save(); // remembers what the page started with
    const saveNow = () => save();
    window.addEventListener('pagehide', saveNow);
    document.addEventListener('visibilitychange', saveNow); // phones may close a page without telling
    return () => {
      window.removeEventListener('pagehide', saveNow);
      document.removeEventListener('visibilitychange', saveNow);
    };
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => save(), SAVE_DELAY);
    return () => clearTimeout(timer);
  });
}
