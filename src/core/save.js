const KEY = 'ember-story-ch1-save';

export function save(state) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ v: 1, state }));
    return true;
  } catch {
    return false;
  }
}

export function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return null;
  try {
    const wrapper = JSON.parse(raw);
    if (wrapper.v !== 1) return null;
    return wrapper.state;
  } catch {
    return null;
  }
}

export function hasSave() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return false;
  try {
    JSON.parse(raw);
    return true;
  } catch {
    return false;
  }
}