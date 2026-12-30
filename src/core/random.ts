/** A source of random numbers in [0, 1) like Math.random; passed in, so generators can be tested. */
export type Random = () => number;

export const pick = <T>(list: readonly T[], random: Random): T => list[Math.floor(random() * list.length)]!;

/** A shuffled copy (Fisher–Yates). */
export function shuffled<T>(list: Iterable<T>, random: Random): T[] {
  const out = [...list];
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out;
}

/** Reproducible random numbers from a seed (Lehmer), for tests and for boards that must stay the same. */
export function seeded(seed: number): Random {
  let s = (Math.abs(Math.floor(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}
