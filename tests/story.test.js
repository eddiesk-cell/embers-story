// t-story-test — tests are the spec for src/data/story/index.js + tutorial.js
// GDD §11 Tutorial, §12 Battles; STORY Scenes/Battle dialogue/Tutorial/Ending
import test from 'node:test';
import assert from 'node:assert/strict';
import { STORY, scene, battleDialogue } from '../src/data/story/index.js';
import { TUTORIAL } from '../src/data/story/tutorial.js';

// STORY Scenes: "Seven scenes: the opening (before B1), one between each battle, and the ending."
const SCENE_IDS = ['S1', 'S2', 'S3', 'S4', 'S5', 'S6', 'S7'];
// STORY §Battle dialogue: B1–B5 (GDD §12 Battles)
const BATTLE_IDS = ['B1', 'B2', 'B3', 'B4', 'B5'];
// GDD §11: T1–T9 in order
const TUTORIAL_IDS = ['T1', 'T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'T8', 'T9'];

// Each node carries speaker, expression and text so the UI can render a portrait + box.
const isNode = (n) => typeof n === 'object' && n !== null
  && typeof n.speaker === 'string' && n.speaker.length > 0
  && typeof n.expression === 'string' && n.expression.length > 0
  && typeof n.text === 'string' && n.text.length > 0;

// S1 "Narrator (neutral): Ashvale. The last village on the river road."
const NARRATOR_EXPR = 'neutral';


test('STORY Scenes: registry holds exactly 7 scenes S1..S7 in chapter order', () => {
  const ids = STORY.map((s) => s.id);
  assert.deepEqual(ids, SCENE_IDS);
  assert.equal(scene('S1').length > 0, true);
  assert.equal(scene('S7').length > 0, true);
});

test('STORY Scenes: scene(id) returns a non-empty Node[] and unknown ids return []', () => {
  for (const id of SCENE_IDS) {
    const nodes = scene(id);
    assert.ok(Array.isArray(nodes), `${id} must be an array`);
    assert.ok(nodes.length >= 5, `${id} must have dialogue`);
    for (const n of nodes) assert.ok(isNode(n), `${id} node malformed`);
  }
  assert.deepEqual(scene('S99'), []); // edge: unknown
  assert.deepEqual(scene(''), []); // edge: empty
  assert.deepEqual(scene(undefined), []);
});

test('STORY Scenes S7: the ending scene ends with the Narrator line "END OF CHAPTER ONE."', () => {
  const last = scene('S7').at(-1);
  assert.equal(last.speaker, 'Narrator');
  assert.equal(last.expression, NARRATOR_EXPR);
  assert.equal(last.text, 'END OF CHAPTER ONE.'); // STORY S7, final line
  // STORY Scenes: the opening beat precedes B1; the ending is the last id.
  assert.equal(scene('S1').at(0).text.includes('Ashvale'), true);
});

test('STORY §Battle dialogue: battleDialogue(id) has pre/mid/victory/defeat and unknown id -> []', () => {
  for (const id of BATTLE_IDS) {
    const d = battleDialogue(id);
    assert.ok(Array.isArray(d.pre) && d.pre.length > 0, `${id} pre-battle`);
    assert.ok(Array.isArray(d.mid) && d.mid.length > 0, `${id} mid triggers`);
    assert.ok(Array.isArray(d.victory) && d.victory.length > 0, `${id} victory`);
    assert.ok(Array.isArray(d.defeat) && d.defeat.length > 0, `${id} defeat`);
    for (const n of [...d.pre, ...d.mid, ...d.victory, ...d.defeat]) {
      assert.ok(isNode(n), `${id} node malformed`);
    }
  }
  assert.deepEqual(battleDialogue('B9'), { pre: [], mid: [], victory: [], defeat: [] }); // unknown
  assert.deepEqual(battleDialogue(''), { pre: [], mid: [], victory: [], defeat: [] }); // empty
});

test('STORY §Battle dialogue B1: 4 mid-battle triggers and Kestrel arrives in victory (GDD §12 B1)', () => {
  const b1 = battleDialogue('B1');
  assert.equal(b1.mid.length, 4); // first KO, Tomas half HP, third enemy down, Seryn half HP
  assert.equal(b1.mid.every((t) => typeof t.trigger === 'string' && t.trigger.length > 0), true);
  // Kestrel joins after B1 (GDD §12 B1 "After"): she is the last victory speaker.
  assert.equal(b1.victory.at(-1).speaker, 'Kestrel');
  assert.equal(b1.pre.at(0).speaker, 'Mother Heslop');
});

test('GDD §11 Tutorial: TUTORIAL is 9 ordered steps T1..T9, none skippable', () => {
  assert.equal(TUTORIAL.length, 9);
  assert.deepEqual(TUTORIAL.map((s) => s.id), TUTORIAL_IDS);
  for (const s of TUTORIAL) {
    assert.equal(typeof s.instruction, 'string');
    assert.ok(s.instruction.length > 0);
    assert.ok(s.trigger !== undefined && s.trigger !== null && s.trigger !== '', `${s.id} trigger`);
    assert.ok(s.complete !== undefined && s.complete !== null && s.complete !== '', `${s.id} complete`);
  }
  // "Steps run in order; a step cannot be skipped."
  assert.equal(TUTORIAL.every((s, i) => s.id === `T${i + 1}`), true);
});

test('GDD §11 Tutorial: T7 Hearth Flare numbers and T9 finish condition', () => {
  const t7 = TUTORIAL.find((s) => s.id === 'T7');
  assert.equal(t7.instruction.includes('Hearth Flare'), true);
  assert.equal(t7.ability, 'Hearth Flare');
  assert.equal(t7.charge, 30);
  assert.equal(t7.rangeMin, 1);
  assert.equal(t7.rangeMax, 5);
  assert.equal(t7.power, 100);
  assert.equal(t7.element, 'Fire');
  const t9 = TUTORIAL.find((s) => s.id === 'T9');
  assert.equal(t9.complete.enemies, 'all'); // all B1 enemies KO'd or Down
  assert.equal(t9.complete.prior, 8); // T1-T8 must be complete
  // Tutorial rules: the player cannot lose B1 during T1-T8; revives at 30% HP, once.
  const t8 = TUTORIAL.find((s) => s.id === 'T8');
  assert.equal(t8.complete.facingChanged, true);
});

test('GDD §11 Tutorial rules: no loss during T1-T8, auto-revive 30% HP once, T6 strip 3 seconds', () => {
  const t6 = TUTORIAL.find((s) => s.id === 'T6');
  assert.equal(t6.complete.secondsVisible, 3);
  assert.equal(TUTORIAL.autoreviveHpPercent, 30);
  assert.equal(TUTORIAL.autoreviveUses, 1);
  assert.equal(TUTORIAL.cannotLoseDuring, 'T1-T8'); // GDD: the player CANNOT lose B1 during T1-T8
  assert.equal(TUTORIAL.canLoseDuring, undefined); // the inverted name must not exist
  // EDGE: after the last step the flag is set and never shown again.
  assert.equal(TUTORIAL.doneFlagAfter, 'T9');
  assert.equal(TUTORIAL[TUTORIAL.length - 1].id, 'T9');
});

test('STORY: registry entries carry a location and a non-empty present list', () => {
  for (const s of STORY) {
    assert.equal(typeof s.location, 'string');
    assert.ok(s.location.length > 0, `${s.id} location`);
    assert.ok(Array.isArray(s.present) && s.present.length > 0, `${s.id} present`);
    assert.equal(scene(s.id).length, s.nodeCount ?? scene(s.id).length);
  }
  // EDGE: S2 town hub — Ash is NOT present yet (she is still at the ford).
  assert.equal(scene('S2').some((n) => n.speaker === 'Ash'), false);
});