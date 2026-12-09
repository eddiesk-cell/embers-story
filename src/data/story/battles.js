// m-data-story-battles — Pre/post battle dialogue B1..B5 (STORY.md §Battle dialogue, verbatim)
export const LINES = {
  b1: {
    pre: [
      { speaker: 'Mother Heslop', expression: 'sad', text: 'The shrine is empty. Hold the line until the smoke clears.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Tomas, stay behind the shrine. I\'ll hold this line.' },
      { speaker: 'Compact soldier', expression: 'neutral', text: 'By order of Draven. Stand aside, or be counted aside.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'You already were.' },
    ],
    mid: [
      { trigger: 'first-enemy-ko', speaker: 'Seryn', expression: 'neutral', text: 'That\'s all it takes. One at a time.' },
      { trigger: 'tomas-half-hp', speaker: 'Tomas', expression: 'sad', text: 'Seryn — I\'m fine. Go. I\'m fine.' },
      { trigger: 'third-enemy-down', speaker: 'Compact soldier', expression: 'surprised', text: 'They\'re holding. Fall back to the road.' },
      { trigger: 'seryn-below-half-hp', speaker: 'Seryn', expression: 'neutral', text: 'Still standing. Still holding.' },
    ],
    victory: [
      { speaker: 'Mother Heslop', expression: 'sad', text: 'They took the ember anyway. But they carried it away.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'We follow. We take it back at the gate.' },
      { speaker: 'Kestrel', expression: 'grin', text: 'You two look like you need bow and blade. Lucky for us.' },
    ],
    defeat: [
      { speaker: 'Mother Heslop', expression: 'sad', text: 'Not today. Rest. The fire will wait for us.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Then we rest. And we try again.' },
    ],
  },
  b2: {
    pre: [
      { speaker: 'Kestrel', expression: 'grin', text: 'Deer-path ahead. Compact crossbows in the ravine. I\'ll pick them off.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Stay high. Kestrel, keep us standing.' },
      { speaker: 'Compact soldier', expression: 'neutral', text: 'The ravine closes. Give up the road or give up the fight.' },
      { speaker: 'Kestrel', expression: 'grin', text: 'Nobody\'s giving up anything today.' },
    ],
    mid: [
      { trigger: 'kestrel-half-hp', speaker: 'Kestrel', expression: 'neutral', text: 'I\'m fine. Stay down. Breathe.' },
      { trigger: 'first-emberwolf-appears', speaker: 'Kestrel', expression: 'surprised', text: 'The wolves — they\'re lit from inside!' },
      { trigger: 'seryn-half-hp', speaker: 'Seryn', expression: 'neutral', text: 'Hold the line. That\'s all any of us can do.' },
      { trigger: 'half-enemies-down', speaker: 'Compact soldier', expression: 'angry', text: 'Fall back! Fall back to the clinic!' },
    ],
    victory: [
      { speaker: 'Marrow', expression: 'neutral', text: 'Clinic\'s here. Refugees. I\'m staying — you go on without me.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Come with us, Marrow.' },
      { speaker: 'Marrow', expression: 'neutral', text: 'Bandages first. Then I\'m yours.' },
      { speaker: 'Kestrel', expression: 'grin', text: 'I\'ve got three left.' },
    ],
    defeat: [
      { speaker: 'Marrow', expression: 'neutral', text: 'Back to town. Bandages. We\'ll do it again.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Again. That\'s the word that wins.' },
    ],
  },
  b3: {
    pre: [
      { speaker: 'Wren', expression: 'neutral', text: 'I\'m not scared. I\'m just, you know, moderately scared.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Stay behind me. Stay on the bridge. That\'s the whole plan.' },
      { speaker: 'Wren', expression: 'surprised', text: 'That\'s not a lot of plan.' },
      { speaker: 'Kestrel', expression: 'grin', text: 'It\'s a good one. She\'s in it.' },
      { speaker: 'Compact rider', expression: 'neutral', text: 'The seal goes to the gate. The girl doesn\'t go home.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'She goes home. Or we go with her.' },
    ],
    mid: [
      { trigger: 'wren-first-hurt', speaker: 'Wren', expression: 'sad', text: 'The letter\'s fine. I\'m fine. The letter\'s fine.' },
      { trigger: 'wren-below-half-hp', speaker: 'Marrow', expression: 'angry', text: 'Someone put a shield in front of the child.' },
      { trigger: 'seryn-half-hp', speaker: 'Seryn', expression: 'neutral', text: 'The bridge holds. I hold.' },
      { trigger: 'half-enemies-down', speaker: 'Compact rider', expression: 'angry', text: 'She crosses. We fall back to the gate.' },
    ],
    victory: [
      { speaker: 'Wren', expression: 'neutral', text: 'The seal\'s delivered. Ash says thank you. I told her you were brave.' },
      { speaker: 'Ash', expression: 'neutral', text: 'I\'m coming with you. The gate took my town\'s fire.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Then point me true. We all go to the gate.' },
      { speaker: 'Kestrel', expression: 'grin', text: 'Four of us now. That\'s a band.' },
    ],
    defeat: [
      { speaker: 'Wren', expression: 'sad', text: 'The seal\'s safe. I\'ll carry it round. You rest.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'No. We walk her home. Then we do it again.' },
    ],
  },
  b4: {
    pre: [
      { speaker: 'Vess', expression: 'neutral', text: 'The leader\'s in the nave. I know her route. I know her keys.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Then we take the chapel. Quiet first, then loud.' },
      { speaker: 'Compact soldier', expression: 'neutral', text: 'The chapel holds the dispatch. We hold the chapel.' },
      { speaker: 'Vess', expression: 'neutral', text: 'Everyone hold something today. Just not the same thing.' },
    ],
    mid: [
      { trigger: 'leader-first-spotted', speaker: 'Vess', expression: 'neutral', text: 'That\'s the one who signed the ration list.' },
      { trigger: 'vess-half-hp', speaker: 'Vess', expression: 'neutral', text: 'Door\'s that way. I\'m not going through it.' },
      { trigger: 'seryn-half-hp', speaker: 'Seryn', expression: 'neutral', text: 'Hold the line. That\'s all any of us can do.' },
      { trigger: 'leader-below-half-hp', speaker: 'Ilyra', expression: 'surprised', text: 'You\'re not supposed to be here.' },
      { trigger: 'leader-defeat', speaker: 'Vess', expression: 'neutral', text: 'The dispatch is hers. That\'s the confession.' },
    ],
    victory: [
      { speaker: 'Ilyra', expression: 'sad', text: 'The dispatch was kept safe. I kept it safe.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Then we carry it to the gate. At dawn.' },
      { speaker: 'Vess', expression: 'neutral', text: 'The chapel\'s quiet now. Let\'s go.' },
    ],
    defeat: [
      { speaker: 'Vess', expression: 'neutral', text: 'Back to the chapel doors. Rest. Then we try the door again.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'The door waits. We don\'t. Again.' },
    ],
  },
  b5: {
    pre: [
      { speaker: 'Ash', expression: 'neutral', text: 'The gate\'s burning. Its fire answers mine. That\'s the price I carry.' },
      { speaker: 'Vess', expression: 'neutral', text: 'Keys are mine. Gates open. Warden\'s a different problem.' },
      { speaker: 'Draven', expression: 'neutral', text: 'The fire must be kept from everyone. Wake it, old friend. I\'ll watch from the road.' },
      { speaker: 'Hollow Warden', expression: 'neutral', text: 'They gave me away. I will keep what is given to no one.' },
      { speaker: 'Kestrel', expression: 'grin', text: 'Big stone. Big fire. Same as always — we pick it apart.' },
    ],
    mid: [
      { trigger: 'warden-phase-2', speaker: 'Hollow Warden', expression: 'angry', text: 'You are keepers. Keepers trade. Keepers burn.' },
      { trigger: 'warden-phase-3', speaker: 'Hollow Warden', expression: 'angry', text: 'I was tended once. Tended, and then traded.' },
      { trigger: 'seryn-half-hp', speaker: 'Seryn', expression: 'neutral', text: 'Hold the line. That\'s all any of us can do.' },
      { trigger: 'warden-below-quarter-hp', speaker: 'Hollow Warden', expression: 'sad', text: '...you carry it gently. For keepers.' },
    ],
    victory: [
      { speaker: 'Hollow Warden', expression: 'sad', text: 'Nine generations of keepers. I am the last. Take the ember. Tend it.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'Then we keep it. With you.' },
      { speaker: 'Ash', expression: 'sad', text: 'The ember\'s quiet now. It\'s waiting for someone kind.' },
    ],
    defeat: [
      { speaker: 'Hollow Warden', expression: 'neutral', text: 'Come back when your fire is steadier. Keepers will return.' },
      { speaker: 'Seryn', expression: 'neutral', text: 'We will. The gate waits. We don\'t get to quit. Again.' },
    ],
  },
};