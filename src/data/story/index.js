// m-data-story-index — registry, scene(id), battleDialogue(id). Sources: docs/STORY.md §Scenes, §Battle dialogue; docs/GDD.md §12
import { S1 } from './s1.js';
import { S2 } from './s2.js';
import { S3 } from './s3.js';
import { S4 } from './s4.js';
import { S5 } from './s5.js';
import { S6 } from './s6.js';
import { S7 } from './s7.js';
import { TUTORIAL } from './tutorial.js';

const node = (speaker, expression, text) => ({ speaker, expression, text });

// STORY §Scenes — seven scenes in chapter order, location/present verbatim.
export const STORY = [
  { id: 'S1', nodes: S1, location: 'village outskirts, dawn', present: ['Seryn', 'Tomas', 'Mother Heslop', 'Kestrel', 'Compact soldiers'] },
  { id: 'S2', nodes: S2, location: 'town of Redwells — smithy yard, morning', present: ['Seryn', 'Kestrel', 'Tomas', 'Old Garren', 'Mother Heslop'] },
  { id: 'S3', nodes: S3, location: 'world map — the river road', present: ['Seryn', 'Kestrel', 'Marrow', 'The Courier'] },
  { id: 'S4', nodes: S4, location: 'world map — the river road, roadside camp', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess'] },
  { id: 'S5', nodes: S5, location: 'ruined chapel, night', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess', 'Sister Ilyra'] },
  { id: 'S6', nodes: S6, location: 'burning fortress gate, firelight', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess', 'Wren', 'Hollow Warden'] },
  { id: 'S7', nodes: S7, location: 'town of Redwells — hearth-shrine, night', present: ['Seryn', 'Kestrel', 'Marrow', 'Ash', 'Vess', 'Wren', 'Mother Heslop', 'Old Garren', 'Tomas', 'villagers'] },
];

export function scene(id) {
  const s = STORY.find((x) => x.id === id);
  return s ? s.nodes : [];
}

// STORY §Battle dialogue — B1..B5, verbatim. Mid-battle triggers carry their trigger text.
const B1 = {
  pre: [
    node('Mother Heslop', 'sad', 'The shrine is empty. Hold the line until the smoke clears.'),
    node('Seryn', 'neutral', "Tomas, stay behind the shrine. I'll hold this line."),
    node('Compact soldier', 'neutral', 'By order of Draven. Stand aside, or be counted aside.'),
    node('Seryn', 'neutral', 'You already were.'),
  ],
  mid: [
    Object.assign(node('Seryn', 'neutral', "That's all it takes. One at a time."), { trigger: 'on first enemy KO' }),
    Object.assign(node('Tomas', 'sad', "Seryn — I'm fine. Go. I'm fine."), { trigger: 'on Tomas at half HP' }),
    Object.assign(node('Compact soldier', 'surprised', "They're holding. Fall back to the road."), { trigger: 'on third enemy down' }),
    Object.assign(node('Seryn', 'neutral', 'Still standing. Still holding.'), { trigger: 'on Seryn dropping below half HP' }),
  ],
  victory: [
    node('Mother Heslop', 'sad', 'They took the ember anyway. But they carried it away.'),
    node('Seryn', 'neutral', 'We follow. We take it back at the gate.'),
    node('Kestrel', 'grin', 'You two look like you need bow and blade. Lucky for us.'),
  ],
  defeat: [
    node('Mother Heslop', 'sad', 'Not today. Rest. The fire will wait for us.'),
    node('Seryn', 'neutral', 'Then we rest. And we try again.'),
  ],
};

const B2 = {
  pre: [
    node('Kestrel', 'grin', 'Deer-path ahead. Compact crossbows in the ravine. I’ll pick them off.'),
    node('Seryn', 'neutral', 'Stay high. Kestrel, keep us standing.'),
    node('Compact soldier', 'neutral', 'The ravine closes. Give up the road or give up the fight.'),
    node('Kestrel', 'grin', "Nobody's giving up anything today."),
  ],
  mid: [
    node('Kestrel', 'neutral', "I'm fine. Stay down. Breathe.", 'trigger', 'on Kestrel at half HP'),
    node('Kestrel', 'surprised', "The wolves — they're lit from inside!", 'trigger', 'on first Kindled (emberwolf) appearing'),
    node('Seryn', 'neutral', 'Hold the line. That’s all any of us can do.', 'trigger', 'on Seryn at half HP'),
    node('Compact soldier', 'angry', 'Fall back! Fall back to the clinic!', 'trigger', 'on half the enemies down'),
  ],
  victory: [
    node('Marrow', 'neutral', "Clinic's here. Refugees. I'm staying — you go on without me."),
    node('Seryn', 'neutral', 'Come with us, Marrow.'),
    node('Marrow', 'neutral', "Bandages first. Then I'm yours."),
    node('Kestrel', 'grin', "I've got three left."),
  ],
  defeat: [
    node('Marrow', 'neutral', 'Back to town. Bandages. We’ll do it again.'),
    node('Seryn', 'neutral', 'Again. That’s the word that wins.'),
  ],
};

const B3 = {
  pre: [
    node('Wren', 'neutral', "I'm not scared. I'm just, you know, moderately scared."),
    node('Seryn', 'neutral', 'Stay behind me. Stay on the bridge. That’s the whole plan.'),
    node('Wren', 'surprised', 'That’s not a lot of plan.'),
    node('Kestrel', 'grin', "It's a good one. She's in it."),
    node('Compact rider', 'neutral', 'The seal goes to the gate. The girl doesn’t go home.'),
    node('Seryn', 'neutral', 'She goes home. Or we go with her.'),
  ],
  mid: [
    node('Wren', 'sad', "The letter's fine. I'm fine. The letter's fine.", 'trigger', 'on Wren first hurt'),
    node('Marrow', 'angry', 'Someone put a shield in front of the child.', 'trigger', 'on Wren below half HP'),
    node('Seryn', 'neutral', 'The bridge holds. I hold.', 'trigger', 'on Seryn at half HP'),
    node('Compact rider', 'angry', 'She crosses. We fall back to the gate.', 'trigger', 'on half the enemies down'),
  ],
  victory: [
    node('Wren', 'neutral', "The seal's delivered. Ash says thank you. I told her you were brave."),
    node('Ash', 'neutral', "I'm coming with you. The gate took my town's fire."),
    node('Seryn', 'neutral', 'Then point me true. We all go to the gate.'),
    node('Kestrel', 'grin', "Four of us now. That's a band."),
  ],
  defeat: [
    node('Wren', 'sad', "The seal's safe. I'll carry it round. You rest."),
    node('Seryn', 'neutral', 'No. We walk her home. Then we do it again.'),
  ],
};

const B4 = {
  pre: [
    node('Vess', 'neutral', "The leader's in the nave. I know her route. I know her keys."),
    node('Seryn', 'neutral', 'Then we take the chapel. Quiet first, then loud.'),
    node('Compact soldier', 'neutral', 'The chapel holds the dispatch. We hold the chapel.'),
    node('Vess', 'neutral', 'Everyone hold something today. Just not the same thing.'),
  ],
  mid: [
    node('Vess', 'neutral', "That's the one who signed the ration list.", 'trigger', 'on the leader (Sister Ilyra) first spotted'),
    node('Vess', 'neutral', "Door's that way. I'm not going through it.", 'trigger', 'on Vess at half HP'),
    node('Seryn', 'neutral', 'Hold the line. That’s all any of us can do.', 'trigger', 'on Seryn at half HP'),
    node('Ilyra', 'surprised', "You're not supposed to be here.", 'trigger', 'on the leader below half HP'),
    node('Vess', 'neutral', "The dispatch is hers. That's the confession.", 'trigger', 'on the leader’s defeat'),
  ],
  victory: [
    node('Ilyra', 'sad', 'The dispatch was kept safe. I kept it safe.'),
    node('Seryn', 'neutral', 'Then we carry it to the gate. At dawn.'),
    node('Vess', 'neutral', "The chapel's quiet now. Let's go."),
  ],
  defeat: [
    node('Vess', 'neutral', 'Back to the chapel doors. Rest. Then we try the door again.'),
    node('Seryn', 'neutral', 'The door waits. We don’t. Again.'),
  ],
};

const B5 = {
  pre: [
    node('Ash', 'neutral', "The gate's burning. Its fire answers mine. That's the price I carry."),
    node('Vess', 'neutral', 'Keys are mine. Gates open. Warden’s a different problem.'),
    node('Draven', 'neutral', "The fire must be kept from everyone. Wake it, old friend. I'll watch from the road."),
    node('Hollow Warden', 'neutral', 'They gave me away. I will keep what is given to no one.'),
    node('Kestrel', 'grin', 'Big stone. Big fire. Same as always — we pick it apart.'),
  ],
  mid: [
    node('Hollow Warden', 'angry', 'You are keepers. Keepers trade. Keepers burn.', 'trigger', 'on the Warden’s first phase break (phase 2)'),
    node('Hollow Warden', 'angry', 'I was tended once. Tended, and then traded.', 'trigger', 'on the Warden’s second phase break (phase 3)'),
    node('Seryn', 'neutral', 'Hold the line. That’s all any of us can do.', 'trigger', 'on Seryn at half HP'),
    node('Hollow Warden', 'sad', '...you carry it gently. For keepers.', 'trigger', 'on the Warden below a quarter HP'),
  ],
  victory: [
    node('Hollow Warden', 'sad', 'Nine generations of keepers. I am the last. Take the ember. Tend it.'),
    node('Seryn', 'neutral', 'Then we keep it. With you.'),
    node('Ash', 'sad', "The ember's quiet now. It's waiting for someone kind."),
  ],
  defeat: [
    node('Hollow Warden', 'neutral', 'Come back when your fire is steadier. Keepers will return.'),
    node('Seryn', 'neutral', 'We will. The gate waits. We don’t get to quit. Again.'),
  ],
};

const BATTLES = { B1, B2, B3, B4, B5 };
const EMPTY = () => ({ pre: [], mid: [], victory: [], defeat: [] });

export function battleDialogue(id) {
  return BATTLES[id] ?? EMPTY();
}

export { TUTORIAL };