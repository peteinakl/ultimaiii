// Small helpers over Math.random — determinism is not needed for play.
export function rand(n) {
  return Math.floor(Math.random() * n);
}

export function randInt(lo, hi) { // inclusive
  return lo + rand(hi - lo + 1);
}

export function chance(p) { // p in 0..1
  return Math.random() < p;
}

export function pick(arr) {
  return arr[rand(arr.length)];
}
