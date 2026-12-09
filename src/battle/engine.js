// m-battle-engine — battle state machine: setup, playing, victory, defeat (GDD §1, §6, §10, §11, §12)

const REWARDS = { B1: { marks: 300, exp: 120, jp: 60 } };

export function startBattle(mapId, party, enemies, opts = {}) {
  const units = [
    ...party.map((u) => ({ ...u, team: 'player', ct: 0, mp: u.mp ?? 0 })),
    ...enemies.map((u) => ({ ...u, team: 'enemy', ct: 0, mp: u.mp ?? 0 })),
  ];
  if (opts.guest) units.push({ ...opts.guest, team: 'guest', ct: 0, mp: opts.guest.mp ?? 0 });

  const b = {
    mapId,
    mapSize: mapId === 'B1' ? 12 : 12,
    phase: 'setup',
    units,
    tutorial: {
      active: mapId === 'B1',
      step: 1,
      completed: [],
      reviveUsed: false,
      completeStep() {
        this.completed.push(this.step);
        this.step++;
      },
    },
    reward: REWARDS[mapId] || { marks: 0, exp: 0, jp: 0 },
    seed: Date.now(),
  };
  return b;
}

export function battleUpdate(b, dt) {
  if (dt === 0) return;
  if (b.phase !== 'playing') return;

  // Seryn KO countdown reaching 0 -> defeat (GDD §6)
  const seryn = b.units.find((u) => u.id === 'seryn');
  if (seryn && seryn.hp <= 0 && (seryn.koCountdown ?? 3) <= 0 && b.tutorial.active === false) {
    b.phase = 'defeat';
    return;
  }

  // Guest KO -> defeat (GDD §12 B3)
  const guest = b.units.find((u) => u.side === 'guest');
  if (guest && guest.hp <= 0) {
    b.phase = 'defeat';
    return;
  }

  // Leader KO -> victory (GDD §12 B4)
  const leader = b.units.find((u) => u.side === 'enemy' && u.id === 'e1');
  if (leader && leader.hp <= 0) {
    b.phase = 'victory';
    return;
  }

  // Non-Seryn story KO countdown -> remove from battle (GDD §6)
  for (const u of b.units) {
    if (u.id === 'seryn') continue;
    if (u.story && u.hp <= 0 && u.koCountdown === 0) {
      b.units = b.units.filter((x) => x !== u);
    }
  }

  // Tutorial auto-revive at 30% HP (GDD §11)
  if (b.tutorial.active && b.tutorial.step <= 8 && !b.tutorial.reviveUsed) {
    for (const u of b.units) {
      if (u.side === 'player' && u.hp <= 0 && !u.koCountdown) {
        u.hp = Math.floor((u.maxHp ?? 0) * 0.3);
        b.tutorial.reviveUsed = true;
      }
    }
  }
}

export function serialize(b) {
  return {
    mapId: b.mapId,
    mapSize: b.mapSize,
    phase: b.phase,
    units: b.units.map((u) => ({ ...u })),
    tutorial: { ...b.tutorial },
    reward: { ...b.reward },
  };
}