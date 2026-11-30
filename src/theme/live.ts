/**
 * Theme-aware values for MODULE-LEVEL constants.
 *
 * Colours must be read while rendering. Sometimes a file needs a derived object
 * (a palette, a map of tone → colour, a shared style). Wrap it here and it is
 * rebuilt whenever the theme changes, while call sites keep using it exactly as
 * before (`palette.primary`, `{...style}`, `list[i]`, `list.map(...)`).
 *
 *   export const palette = liveObject(() => ({ a: c.primary, b: mix(c.primary, c.text, 0.4) }));
 *   export const ramp    = liveArray(() => [c.primary, c.secondary]);
 */
import { getTheme } from './theme';

const memo = <T,>(factory: () => T): (() => T) => {
  let builtFor: string | null = null;
  let value: T;
  return () => {
    const name = getTheme();
    if (builtFor !== name) {
      value = factory();
      builtFor = name;
    }
    return value;
  };
};

/** An object whose values depend on the active theme. Supports property access, `in`, spread and Object.keys. */
export const liveObject = <T extends object>(factory: () => T): T => {
  const current = memo(factory);
  return new Proxy({} as T, {
    get: (_t, key) => Reflect.get(current(), key),
    has: (_t, key) => key in current(),
    ownKeys: () => Reflect.ownKeys(current()),
    getOwnPropertyDescriptor: (_t, key) => {
      const d = Reflect.getOwnPropertyDescriptor(current(), key);
      return d ? { ...d, configurable: true } : undefined;
    },
  });
};

/** An array whose items depend on the active theme. Supports indexing, `.length`, `.map`, `.filter`, iteration. */
export const liveArray = <T,>(factory: () => T[]): readonly T[] => {
  const current = memo(factory);
  return new Proxy([] as T[], {
    get: (_t, key) => Reflect.get(current(), key),
    has: (_t, key) => key in current(),
    ownKeys: () => Reflect.ownKeys(current()),
    getOwnPropertyDescriptor: (_t, key) => {
      const d = Reflect.getOwnPropertyDescriptor(current(), key);
      if (!d) return undefined;
      // `length` is non-configurable on the array target and must stay so.
      return key === 'length' ? d : { ...d, configurable: true };
    },
  });
};
