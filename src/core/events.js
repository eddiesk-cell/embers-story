const handlers = new Map();

export function on(name, fn) {
  if (!handlers.has(name)) handlers.set(name, []);
  handlers.get(name).push(fn);
  return () => {
    const arr = handlers.get(name);
    if (arr) {
      const idx = arr.indexOf(fn);
      if (idx !== -1) arr.splice(idx, 1);
    }
  };
}

export function emit(name, payload) {
  const set = handlers.get(name);
  if (set) set.forEach(fn => fn(payload));
}

export function clear() {
  handlers.clear();
}