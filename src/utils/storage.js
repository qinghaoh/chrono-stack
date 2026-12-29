/**
 * The storage of the browser, which may be turned off or full. Then nothing is kept, and the
 * page works without it.
 */
function guard(getStorage) {
  const attempt = (action) => {
    try {
      return action(getStorage());
    } catch {
      return null;
    }
  };

  return {
    get: key => attempt(storage => storage.getItem(key)),
    set: (key, value) => attempt((storage) => {
      storage.removeItem(key); // when the new value is too large, the old one shouldn't come back either
      storage.setItem(key, value);
    }),
  };
}

export const tabStorage = guard(() => window.sessionStorage); // until the tab is closed
export const browserStorage = guard(() => window.localStorage);
