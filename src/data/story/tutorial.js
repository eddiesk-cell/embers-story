// m-data-story-tutorial — Tutorial steps T1..T9 per GDD §11
const TUTORIAL = [
  { id: 'T1', instruction: 'Select a unit.', trigger: 'any-click-on-friendly-unit', complete: { selected: true } },
  { id: 'T2', instruction: 'Move onto the highlighted tile.', trigger: 'unit-selected', complete: { movedToHighlighted: true, orMoveUsed: true } },
  { id: 'T3', instruction: 'Climb the ledge to reach higher ground.', trigger: 'adjacent-to-higher-H-tile', complete: { heightGE: 'ledge-H', standingOn: true } },
  { id: 'T4', instruction: 'Attack the Compact Soldier.', trigger: 'enemy-in-weapon-range-and-LOS', complete: { attackDeclared: true } },
  { id: 'T5', instruction: 'Circle behind the Compact Soldier and strike its back.', trigger: 'orthogonally-opposite-enemy-facing', complete: { backHitBonus: 20 } },
  { id: 'T6', instruction: 'Watch the turn-order strip.', trigger: 'T5-complete', complete: { secondsVisible: 3, orAdvancedTurn: true } },
  { id: 'T7', instruction: 'Cast Hearth Flare on the Compact Soldier.', trigger: 'mother-heslop-in-party-and-in-range', ability: 'Hearth Flare', charge: 30, rangeMin: 1, rangeMax: 5, power: 100, element: 'Fire', complete: { resolved: true } },
  { id: 'T8', instruction: 'End your turn with Wait and choose a facing.', trigger: 'any-unit-turn', complete: { waitChosen: true, facingChanged: true } },
  { id: 'T9', instruction: 'Defeat the remaining Compact Soldiers.', trigger: 'T1-T8-complete', complete: { enemies: 'all', prior: 8 } },
];

TUTORIAL.autoreviveHpPercent = 30;
TUTORIAL.autoreviveUses = 1;
TUTORIAL.cannotLoseDuring = 'T1-T8';
TUTORIAL.doneFlagAfter = 'T9';

export { TUTORIAL };
