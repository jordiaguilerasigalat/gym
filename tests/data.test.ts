import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';

import { canDo, DEFAULT_PLACES } from '@/data/equipment';
import { catalog, getDays, setActivePlan } from '@/data/plan';
import { splitCustomDays } from '@/data/splits';
import { techniqueOf } from '@/data/technique';

const IMAGES = readFileSync('src/data/images.ts', 'utf8');

describe('dades dels exercicis', () => {
  it('tots tenen tècnica i els de pes corporal no parlen de triar pes', () => {
    for (const e of catalog()) {
      expect(techniqueOf(e.id), e.id).toBeTruthy();
      if (e.load === 'corporal') expect(e.start, e.id).not.toMatch(/tanteja amb un pes/i);
    }
  });

  it('tots tenen foto menys els que ja se sap', () => {
    const without = catalog().filter((e) => !IMAGES.includes(`'${e.id}':`)).map((e) => e.id);
    expect(without).toEqual(['lib-flexions-pica']);
  });

  it('a Casa (manuelles, banc i el·líptica) tots els exercicis dels plans de 3, 4 i 5 dies es poden fer', () => {
    const casa = DEFAULT_PLACES.find((p) => p.id === 'casa')!;
    for (const split of [3, 4, 5] as const) {
      setActivePlan(splitCustomDays(split), [], casa, []);
      for (const d of getDays()) {
        const ids = d.exercises.map((e) => e.id);
        expect(new Set(ids).size, `${split} ${d.key} repetits`).toBe(ids.length);
        for (const e of d.exercises) {
          expect(canDo(e.id, casa), `${split} ${d.key} ${e.id}`).toBe(true);
          expect(`${e.name} ${e.start} ${e.warmup.join(' ')}`, `${split} ${d.key} ${e.id}`).not.toMatch(/barra|màquina|politja|multipower/i);
        }
      }
    }
    setActivePlan(null);
  });
});
