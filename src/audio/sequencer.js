const SEMI = { c:0,'c#':1,db:1,d:2,'d#':3,eb:3,e:4,f:5,'f#':6,gb:6,g:7,'g#':8,ab:8,a:9,'a#':10,bb:10,b:11 };

export function noteToFreq(name) {
  if (name == null) return null;
  const m = /^([a-gA-G])([#b]?)(\d)$/.exec(name);
  if (!m) return null;
  const midi = 12 * ((+m[3]) + 1) + SEMI[m[1].toLowerCase() + (m[2] || '')];
  return +(440 * 2 ** ((midi - 69) / 12)).toFixed(1);
}