# Ember's Story — Chapter 1: Story and Dialogue

Row `p0-story`. Chapter skeleton is fixed by MASTERPLAN.md (B1–B5). All characters below are the story
names for the roles the GDD refers to as Hero, Recruit 1/2/3, Guest, Boss.

## World

- The world is **Hearthland**, a temperate land of valleys, forest ravines and old fortress roads.
- **Embers** are shards of the First Fire — a source of fire and life that fell long ago and still
  glows in deep seams beneath the land. Towns keep one ember in a hearth-shrine; it warms, lights
  and grows food. A town without an ember slowly dies.
- Embers can be carried, and they answer to a strong will — the rare **Ember-touched** can shape
  flame, ice and storm from one. The order called **Ashwardens** was built to guard the embers.
- **The Ashwardens** — once guardians of all Hearthland's embers. After the Long Winter they
  declared they alone could ration the fire, and began taking embers from weaker towns.
- **The Cindren Compact** — the Ashwarden war machine: heavy infantry, crossbows and war-priests.
- **The Freehearth League** — towns and villages that keep their own hearths. Poorly armed, brave.
- **The Kindled** — creatures stirred awake by raw ember-light: emberwolves, cinder crawlers,
  ash-hounds. They fight for whoever's fire burns brightest.
- The chapter covers one season's worst month: the Compact has taken Ashvale's ember and is
  marching on the Freehearth villages along the river road.
- Themes: what fire costs, who is allowed to hold it, and the difference between guarding a
  flame and owning it.

## Cast

**Hero — Seryn (sword fighter, Hero).** Age 26. Former Ashwarden sergeant who walked away when the
order began rationing fire by decree. Carries a plain blade called Kindness, the sword she took
from the pyre at her village. Quiet, deliberate, tired but not bitter; speaks in short sentences and
never raises her voice. Joins: she is already the player character at the start of Chapter 1.
Voice: "Hold the line. That's all any of us can do."

**Recruit 1 — Kestrel (archer).** Age 19. A Freehearth scout from Ashvale who knows every deer-path
in the ravines. Fast to grin, faster to loose an arrow; calls everyone "bird" until they earn a name.
Joins: after B1, in the town of Redwells, when she talks her way past the Compact cordon to enlist.
Voice: "Everything's a target. I've got three left."

**Recruit 2 — Marrow (healer).** Age 34. A battlefield nurse who lost her ward to a ration riot and
now trusts bandages over decrees. Dry, steady, unflappable; the only one who can make the band
laugh at its own funeral. Joins: after B2, at the ravine clinic where she is treating refugees.
Voice: "Stay down. Breathe. I'll be back."

**Recruit 3 — Ash (fire/element caster).** Age 22. An Ember-touched foundry worker from the river
towns whose hands light when she is afraid. Earnest, stubborn, apologetic about her own power;
afraid of what the Compact did to her hometown to get it. Joins: after B3, when she walks out of
the burning ford and offers her fire to the band. Voice: "I'll burn bright. Just point me true."

**Recruit 4 — Vess (rogue).** Age 28. A Compact deserter who carries the order's seal and hates
what it bought. Watchful, sardonic, always half a step toward the door; debts he never names.
Joins: after B4 — he appears at the ruined chapel carrying the order's dispatch that undoes
Commander Draven's story. Voice: "I know where the keys are. That's all you need from me."

**Guest — Wren (protected in B3).** Age 12, a courier girl carrying the Freehearth League's
counter-seal to the river towns. Stubborn, chattering, tries to be brave and mostly is. The band
escorts her across the ford at dusk while Compact riders shadow the road.
Voice: "I'm not scared. I'm just, you know, moderately scared."

**Antagonists — Commander Cael Draven (Ashwarden) and Sister Ilyra (war-priest).** Draven, age 50:
the officer who rationed the fire by decree and burned towns that refused. Not a monster — a true
believer who believes scarcity makes people cruel, and cruelty makes them strong. Ilyra, age 40:
his priest, who tends the Compact's ember-forges and knows the embers are not dying as much as
being *used* by something. Voice (Draven): "Fire given free is fire spent twice."

**B5 Boss — The Hollow Warden.** Ageless. The guardian statue of the Ember Gate fortress, animated
by a great ember driven into its chest — the last door of the Long Winter. It speaks in a voice
like coals shifting, and it grieves: it remembers being tended, and being traded away.
Voice: "They gave me away. I will keep what is given to no one."

**Minor characters**
- **Mother Heslop** — the hearth-keeper of Ashvale, age 70. Tends the last ember in the village.
- **Tomas** — Seryn's brother, a militiaman of Ashvale, age 24. Warm, reckless, wounded in B1;
  stays in Redwells to guard the town. Alive; greets the band at the ending.
- **Old Garren** — Redwells' smith, age 60. Gruff, keeps the Freehearth armory, sells the band their steel.
- **The Courier** — a hooded rider of the Freehearth League who carries news between towns.

## Portraits

Every speaking character gets a 64x64 pixel-art portrait drawn in code (canvas, NearestFilter).
Palette note: skin tones below are warm-neutral; keep faces readable at 64x64 (large eye pixels,
simple shading). Expression set needed for all: **neutral, angry, sad, surprised** (Kestrel also
needs `grin`; the Hollow Warden needs `neutral, angry, sad` only — its face never surprises).

- **Seryn (Hero)** — skin #C68642; hair dark brown #3B2B20, shoulder-length, loose strands tied back;
  eyes amber #D98E32; face oval, strong jaw; marks: old burn scar across left brow; outfit: ash-grey
  cloak #4A4A4F over rust-red tunic #8A3324, leather straps #5C4326.
- **Kestrel (Recruit 1, archer)** — skin #E0AC69; hair copper #B5541E, short with a braided tail;
  eyes green #3E7C4F; face narrow, freckled; marks: freckles across nose; outfit: hunter-green hood
  #3F5D3A, brown leathers #6B4B2E, quiver of arrow-shafts #8A6B3F.
- **Marrow (Recruit 2, healer)** — skin #8D5524; hair black #1C1C1C, close-cropped grey at temples;
  eyes brown #5A3820; face round, kind lines; marks: bandage wrap on right wrist; outfit: cream robe
  #D8CBA4, sage apron #7A8B6F, red healing-thread accents #A03A2E.
- **Ash (Recruit 3, fire caster)** — skin #F1C27D; hair black-red #4A1F1F, short and messy, ends
  glowing faintly; eyes ember-orange #FF7A29; face heart-shaped; marks: ember-glow lines on both
  forearms; outfit: charcoal coat #2E2A28 with ember seams #FF5A1F, soot smudges on cheeks.
- **Vess (Recruit 4, rogue)** — skin #A06B3E; hair dark #241E1B, shaved sides with a long top knot;
  eyes grey #6E7B85; face angular, thin; marks: Compact brand (circle-and-flame) on neck; outfit:
  night-black leather #232323, dark-teal scarf #2F4B4E, brass keys #B08D3C at the belt.
- **Wren (Guest)** — skin #E8B98B; hair auburn #7A3B2E, two short braids; eyes hazel #8A6B3F; face
  round, childlike; marks: mud smudges, a scraped knee; outfit: courier's blue coat #3A5A8C, satchel
  #6B4B2E, paper seal wrapped in red cloth #A03A2E.
- **Commander Draven (antagonist)** — skin #D9A066; hair grey-white #C9C4BC, cropped military;
  eyes steel #4A5560; face square, stern; marks: ash-grey moustache trimmed short; outfit: ashwarden
  plate #3A3F45 with ember-red tabard #7A2A22, brass rank pins #B08D3C.
- **Sister Ilyra (antagonist)** — skin #E3B587; hair white-grey #D8D4CC, fully covered by a hood;
  eyes pale #7FA3B8; face long, serene; marks: ember-sear rings on both fingers; outfit: charcoal
  vestment #2B2B30, ember-thread trim #FF5A1F, iron rosette #6E6E73.
- **The Hollow Warden (B5 Boss)** — skin: cracked stone #7A756E with glowing seams #FF5A1F; hair:
  none — stone crown shards #4A453F; eyes: furnace-white #FFF3D6 burning from socket cracks; face:
  massive, blocky, cathedral-like; marks: a great ember lodged in the chest cavity, chains of office
  hanging from its wrists; outfit: remnants of a warden's cloak #3F3A45, melted to the shoulders.
- **Mother Heslop (minor)** — skin #D9A87C; hair white #E8E6E1, in a bound bun; eyes grey #8A8F94;
  face lined, gentle; marks: ember-scald burn on right palm; outfit: hearth-brown shawl #5C4326,
  grey dress #6B6560.
- **Tomas (minor)** — skin #C68642; hair brown #4A3524, tousled; eyes amber #D98E32; face oval;
  marks: none; outfit: militia red #A03A2E, leather jerkin #5C4326.
- **Old Garren (minor)** — skin #B5764A; hair grey #9A948C, bushy; eyes brown #5A3820; face wide;
  marks: soot in the wrinkles of his hands; outfit: smith's leather #4A3524, bare scarred arms.
- **The Courier (minor)** — skin #8D5524; hair black #1C1C1C (hidden under hood); eyes brown #5A3820;
  face hidden in shadow, only mouth visible; marks: none; outfit: league cloak #3F5D3A, dust-grey
  travel wraps #6B6560.
- **Compact soldier (generic)** — helmet iron-grey #4A4F55 covering the head; face entirely in
  shadow, no features visible except the mouth; skin: shadow #1A1A1C; eyes: none (hidden); marks:
  none; outfit: iron plate #3A3F45, ember-red tabard #7A2A22. Expressions needed: **neutral, angry,
  surprised** (mouth-only — jaw drops for surprise, tightens for anger).

Expression rendering note for the art agent: draw each expression as a variant of the same base
head; only eyes, brows and mouth change. Keep 1-pixel outlines; no anti-aliasing.

## Name pools

For tavern recruits (randomly generated named units). 24 given names, mixed genders, same world
style. Surnames are drawn from the town or region (e.g. "of Ashvale", "Redwells", "River-town").

- Aldric, Bran, Cael, Doria, Edda, FJorn, Greta, Halvar, Ingrid, Jory, Kira, Leofric
- Maren, Niall, Orla, Petyr, Quill, Rowan, Sigrid, Torval, Una, Varik, Wenda, Yorn

## Scenes

Seven scenes: the opening (before B1), one between each battle, and the ending. Dialogue format:
`Speaker (expression): line`. Locations follow the chapter skeleton (biomes, the town, the world map).

### S1 — The Ember Taken

Location: village outskirts, dawn (same map as B1; story beat before the tutorial battle).
Present: Seryn, Tomas, Mother Heslop, Kestrel (distant, on the ridge), Compact soldiers (off-screen).
Staging: Seryn and Tomas walk to the hearth-shrine at map centre; Mother Heslop stands at the
shrine steps; Kestrel is a tiny sprite on the east ridge, watching. Tomas paces; Seryn stands still.

Narrator (neutral): Ashvale. The last village on the river road. Its ember has burned for nine generations.
Narrator (neutral): This morning the Cindren Compact came to collect it.
Mother Heslop (sad): The decree says every hearth gives up one ember. Ours is all that's left.
Tomas (angry): All that's left? We'd starve in a week with that fire gone.
Compact soldier (neutral): By order of Commander Draven. The ember is claimed for the war.
Mother Heslop (sad): It's not fuel. It's the reason we're here.
Seryn (neutral): Step aside. We'll carry it to Redwells ourselves.
Compact soldier (angry): Carry it? The Compact marches with it.
Tomas (angry): Then we'll take it back with our hands.
Seryn (neutral): Tomas. Not yet.
Tomas (angry): Not yet? They'll empty the shrine by noon.
Narrator (neutral): Tomas runs for the shrine. Seryn follows. Kestrel lowers her bow — she cannot
help from up there. Not yet.
Mother Heslop (sad): The fire answers no one who comes empty-handed.
Seryn (neutral): Then I come empty-handed.
Narrator (neutral): The soldiers form up around the shrine. Seryn draws Kindness.
Mother Heslop (sad): Go on, girl. Hold the line.
Seryn (neutral): I always do.
Narrator (neutral): Battle B1 begins. The tutorial skirmish.

### S2 — Redwells, and the Road to the Ravine

Location: town of Redwells — smithy yard, morning (town hub).
Present: Seryn, Kestrel, Tomas (wounded, bandaged), Old Garren, Mother Heslop.
Staging: Garren works at an anvil under the awning; Tomas sits on a crate; Kestrel leans on a post;
Seryn and Mother Heslop stand near the gate. Ash is NOT here yet — she is still at the ford.

Old Garren (neutral): The shrine's empty. Nine generations, gone in a morning.
Mother Heslop (sad): The Compact took it to the Ember Gate. Draven means to feed it to the war.
Tomas (angry): Then we take it back.
Seryn (neutral): With what? Two of us and a militia spear.
Old Garren (neutral): There's a forge in the river towns. Ash works there. Ember-touched.
Kestrel (grin): The one who lit the whole quay when the Compact came asking?
Old Garren (neutral): That one. Stubborn as a mule. Kind as bread.
Mother Heslop (sad): If the gate falls, the river towns fall with it.
Seryn (neutral): Then we go to the gate. All of us.
Tomas (neutral): I'm staying. Redwells needs hands and the wounded need someone.
Seryn (neutral): Good. Guard the town, brother. That's an order.
Kestrel (grin): I know every deer-path to the ravine. That's how we get there quiet.
Old Garren (neutral): Take this. Sharpened yesterday. For whoever's brave enough.
Seryn (neutral): I'll take it.
Narrator (neutral): Rest at the town. Recruit, shop, change jobs. The road to the ravine opens at noon.

### S3 — The Courier's Plea

Location: world map — the river road (travel beat between B2 and B3).
Present: Seryn, Kestrel, Marrow; The Courier (arrives at camp).
Staging: the band stands around a campfire at map centre; the Courier rides in from the west edge
and dismounts. Kestrel steps up to meet him; Marrow tends the fire.

The Courier (neutral): Freehearth League. Rider, not soldier. Sorry to find you at camp.
Kestrel (neutral): We're listening.
The Courier (neutral): A girl named Wren. She carries the League's counter-seal to the river towns.
Marrow (neutral): A child, alone?
The Courier (neutral): Her escort was killed at the ford. She's twelve. She's still walking.
Seryn (neutral): Where's the seal going?
The Courier (neutral): To Ash, at the foundry. If the Compact holds the gate, the towns burn.
Kestrel (grin): So the girl walks into fire with a letter. Good kid.
Seryn (neutral): We meet her at the ford at dusk. Escort her across.
Marrow (neutral): I'll bandage her scrapes first. She'll want to argue.
The Courier (neutral): She will. Then she'll thank you. They always do.
Seryn (neutral): Move out. Dusk at the ford.
Narrator (neutral): The world map opens. Travel east along the river road to the crossing.

### S4 — The Deserter

Location: world map — the river road, roadside camp (travel beat between B3 and B4).
Present: Seryn, Kestrel, Marrow, Ash; Vess (arrives from the treeline).
Staging: the band rests beside the campfire at map centre; Vess steps out of the dark at the east
edge, hands open, showing the Compact seal on a chain. Kestrel nocks an arrow; Vess holds still.

Narrator (neutral): A stranger walks out of the dark with both hands open.
Vess (neutral): Compact deserter. The seal on my neck bought what it bought. I'm returning it.
Kestrel (neutral): Lower the bow, bird. He's carrying the order's seal on his own neck.
Ash (neutral): That's a forge-brand. That man worked the Compact's fires.
Vess (neutral): I wrote the ration lists. Every name on them was a town I signed shut.
Marrow (neutral): Then carry the rest of them. You look like you need bandages.
Vess (neutral): There's a chapel two miles east. Draven's captain keeps a dispatch there —
the one that undoes his story. I know the route. I know the keys.
Seryn (neutral): Then we walk into that chapel together.
Vess (neutral): You'd have a rogue. I've debts no one's collecting. Collect them here.
Kestrel (grin): Four of us now. That's a band.
Narrator (neutral): The world map opens. Travel east to the ruined chapel.

### S5 — The Burned Letter

Location: ruined chapel, night (after B4; story beat before B5).
Present: Seryn, Kestrel, Marrow, Ash, Vess; Sister Ilyra (revealed, taken prisoner).
Staging: the band stands in the ruined nave; Ilyra is held at centre, kneeling but upright; Vess
stands apart near a broken pillar, holding out a dispatch scroll; Ash paces near the altar.

Narrator (neutral): The chapel is quiet now. The war-priest is not.
Vess (neutral): I carried this dispatch for nine years. Here. Read it.
Seryn (neutral): "The embers are not fuel. The Gate is a door. Keep it shut."
Ilyra (neutral): You read fast for a sergeant.
Kestrel (angry): You heard that from where you were kneeling?
Ilyra (neutral): I heard all of it. That's the trouble with priests.
Marrow (neutral): The ration decrees. Your hand on them, Vess?
Vess (neutral): My hand on every one. I wrote what Draven said. I never wrote what it cost.
Seryn (neutral): The Hollow Warden. What is it really?
Ilyra (neutral): A warden of the First Fire. Grieved past sense. The ember in its chest is the last
door of the Long Winter. We opened it. It opened us back.
Ash (angry): You opened a door you couldn't close?
Ilyra (neutral): We opened what was given to us. That is all anyone was ever given.
Kestrel (neutral): So Draven sends us all to die at a gate he's afraid of.
Ilyra (sad): Commander Draven is not afraid. He is sorry. Those are different, and worse.
Seryn (neutral): Where is he now?
Ilyra (neutral): At the gate. Praying. It did not answer. He prays anyway.
Vess (neutral): Then we go say hello. I know the gate keys. That's all you need from me.
Marrow (neutral): Bandages packed. Whatever walks out of there, I'll be behind it.
Narrator (neutral): The band rises. The road to the Ember Gate opens at dawn.

### S6 — What the Gate Kept

Location: burning fortress gate, firelight (after B5; story beat before the ending).
Present: Seryn, Kestrel, Marrow, Ash, Vess, Wren; the Hollow Warden (fallen, dimming).
Staging: the Warden kneels at the gate's heart, its chest-ember flickering low; the band gathers
around it; Wren stands closest, holding the red cloth bundle.
Narrator (neutral): The gate is open. The Warden is kneeling. Its fire is almost gone.
Wren (sad): It's crying. Stone can cry?
Hollow Warden (sad): I remember being tended. I remember being traded.
Ash (sad): We're not trading you. We're opening the door.
Hollow Warden (sad): The door was never the gate. It was the keeping.
Seryn (neutral): Then we keep it. With you.
Hollow Warden (sad): Nine generations of keepers. I am the last. Take the ember. Tend it.
Kestrel (neutral): And you?
Hollow Warden (sad): I will rest. A warden should not outlive his watch.
Marrow (neutral): Come with us. Rest is a good place to start.
Hollow Warden (sad): Small words. Kind ones. I will carry them.
Narrator (neutral): The ember leaves the Warden's chest, warm as a hearth, quiet as snow.
Wren (neutral): The League's seal. For Ash. And the keepers' charter. For all of you.
Seryn (neutral): Chapter one ends. The fire is loose in the world again.
Narrator (neutral): Somewhere far away, a second ember answers — and something older wakes to it.

### S7 — The Road Back (ending scene)

Location: town of Redwells — hearth-shrine, night (chapter-end scene).
Present: Seryn, Kestrel, Marrow, Ash, Vess, Wren, Mother Heslop, Old Garren, Tomas, villagers.
Staging: the band stands before the empty shrine; Mother Heslop holds the relit ember; villagers
gather behind; Tomas stands with the militia guard near the shrine's side; Wren steps forward
with the charter scroll.

Mother Heslop (neutral): The ember is lit again. Nine generations. One more dawn.
Old Garren (neutral): The Forge-master's chariot came at dusk. The river towns stand.
Wren (neutral): The League says: keepers, not owners. The charter says it plain.
Kestrel (grin): "Keepers, not owners." I'm putting that on a banner.
Marrow (neutral): Ash, your hands. They're still glowing.
Ash (neutral): It's the ember. It answers now. It'll always answer. That's the price.
Vess (neutral): The Compact will come for it again. Draven doesn't surrender beliefs.
Seryn (neutral): Then we'll be ready. We keep it ourselves, all of us, together.
Tomas (neutral): Told you. Hold the line. That's all any of us can do.
Seryn (neutral): I know, Tomas. I'm holding it.
Mother Heslop (neutral): He would have liked this night, all of them.
Narrator (neutral): The band stands watch over the flame. The fire is loose in the world.
Hollow Warden's voice *(far away, echo)*: Tend it well. Something older is waking.
Narrator (neutral): END OF CHAPTER ONE.

## Battle dialogue

Format: `Speaker (expression): line`. Pre-battle plays before each battle; mid-battle triggers fire
on their condition; victory/defeat play on the result.

### B1 — Tutorial skirmish (village outskirts, dawn)

Pre-battle:
- Mother Heslop (sad): The shrine is empty. Hold the line until the smoke clears.
- Seryn (neutral): Tomas, stay behind the shrine. I'll hold this line.
- Compact soldier (neutral): By order of Draven. Stand aside, or be counted aside.
- Seryn (neutral): You already were.

Mid-battle triggers:
- on first enemy KO: Seryn (neutral): That's all it takes. One at a time.
- on Tomas at half HP: Tomas (sad): Seryn — I'm fine. Go. I'm fine.
- on third enemy down: Compact soldier (surprised): They're holding. Fall back to the road.
- on Seryn dropping below half HP: Seryn (neutral): Still standing. Still holding.

Victory:
- Mother Heslop (sad): They took the ember anyway. But they carried it away.
- Seryn (neutral): We follow. We take it back at the gate.
- Kestrel (grin) *(from the ridge, arriving)*: You two look like you need bow and blade. Lucky for us.

Defeat:
- Mother Heslop (sad): Not today. Rest. The fire will wait for us.
- Seryn (neutral): Then we rest. And we try again.

### B2 — Forest ravine (mossy ravine, noon)

Pre-battle:
- Kestrel (grin): Deer-path ahead. Compact crossbows in the ravine. I'll pick them off.
- Seryn (neutral): Stay high. Marrow, keep us standing.
- Compact soldier (neutral): The ravine closes. Give up the road or give up the fight.
- Marrow (neutral): Nobody's giving up anything today.

Mid-battle triggers:
- on Marrow at half HP: Marrow (neutral): I'm fine. Stay down. Breathe.
- on first Kindled (emberwolf) appearing: Kestrel (surprised): The wolves — they're lit from inside!
- on Seryn at half HP: Seryn (neutral): Hold the line. That's all any of us can do.
- on half the enemies down: Compact soldier (angry): Fall back! Fall back to the clinic!

Victory:
- Marrow (neutral): Clinic's here. Refugees. I'm staying — you go on without me.
- Seryn (neutral): Come with us, Marrow.
- Marrow (neutral): Bandages first. Then I'm yours.
- Kestrel (grin): Told you she'd join. I've got three left.

Defeat:
- Marrow (neutral): Back to town. Bandages. We'll do it again.
- Seryn (neutral): Again. That's the word that wins.

### B3 — River crossing (river ford + bridge, dusk; protect the guest)

Pre-battle:
- Wren (neutral): I'm not scared. I'm just, you know, moderately scared.
- Seryn (neutral): Stay behind me. Stay on the bridge. That's the whole plan.
- Wren (surprised): That's not a lot of plan.
- Kestrel (grin): It's a good one. She's in it.
- Compact rider (neutral): The seal goes to the gate. The girl doesn't go home.
- Seryn (neutral): She goes home. Or we go with her.

Mid-battle triggers:
- on Wren first hurt: Wren (sad): The letter's fine. I'm fine. The letter's fine.
- on Wren below half HP: Marrow (angry): Someone put a shield in front of the child.
- on Seryn at half HP: Seryn (neutral): The bridge holds. I hold.
- on half the enemies down: Compact rider (angry): She crosses. We fall back to the gate.

Victory:
- Wren (neutral): The seal's delivered. Ash says thank you. I told her you were brave.
- Ash (neutral) *(arriving, arms glowing)*: I'm coming with you. The gate took my town's fire.
- Seryn (neutral): Then point me true. We all go to the gate.
- Kestrel (grin): Four of us now. That's a band.

Defeat:
- Wren (sad): The seal's safe. I'll carry it round. You rest.
- Seryn (neutral): No. We walk her home. Then we do it again.

### B4 — Ruined chapel (ruins at night; defeat the leader)

Pre-battle:
Vess (neutral): The leader's in the nave. I know her route. I know her keys.
Seryn (neutral): Then we take the chapel. Quiet first, then loud.
Compact soldier (neutral): The chapel holds the dispatch. We hold the chapel.
Vess (neutral): Everyone hold something today. Just not the same thing.

Mid-battle triggers:
- on the leader (Sister Ilyra) first spotted: Vess (neutral): That's the one who signed the ration list.
- on Vess at half HP: Vess (neutral): Door's that way. I'm not going through it.
- on Seryn at half HP: Seryn (neutral): Hold the line. That's all any of us can do.
- on the leader below half HP: Ilyra (surprised): You're not supposed to be here.
- on the leader's defeat: Vess (neutral): The dispatch is hers. That's the confession.

Victory:
- Ilyra (sad): The dispatch was kept safe. I kept it safe.
- Seryn (neutral): Then we carry it to the gate. At dawn.
- Vess (neutral): The chapel's quiet now. Let's go.

Defeat:
- Vess (neutral): Back to the chapel doors. Rest. Then we try the door again.
- Seryn (neutral): The door waits. We don't. Again.

### B5 — Ember gate (burning fortress gate; defeat the Hollow Warden)

Pre-battle:
- Ash (neutral): The gate's burning. Its fire answers mine. That's the price I carry.
- Vess (neutral): Keys are mine. Gates open. Warden's a different problem.
- Draven (neutral): I rationed the fire because it must be spent. I was wrong. Spend it well.
- Draven (neutral): Wake it, old friend. I'll watch from the road.
- Hollow Warden (neutral) *(from the gate)*: They gave me away. I will keep what is given to no one.
- Kestrel (grin): Big stone. Big fire. Same as always — we pick it apart.

Mid-battle triggers:
- on the Warden's first phase break (phase 2): Hollow Warden (angry): You are keepers. Keepers trade. Keepers burn.
- on the Warden's second phase break (phase 3): Hollow Warden (angry): I was tended once. Tended, and then traded.
- on Seryn at half HP: Seryn (neutral): Hold the line. That's all any of us can do.
- on the Warden below a quarter HP: Hollow Warden (sad): ...you carry it gently. For keepers.

Victory (costly):
- Hollow Warden (sad): Nine generations of keepers. I am the last. Take the ember. Tend it.
- Seryn (neutral): Then we keep it. With you.
- Ash (sad): The ember's quiet now. It's waiting for someone kind.

Defeat:
- Hollow Warden (neutral): Come back when your fire is steadier. Keepers will return.
- Seryn (neutral): We will. The gate waits. We don't get to quit. Again.

## Tutorial

B1 is the guided tutorial. Mentor lines are spoken by **Mother Heslop** (in-world, warm, plain);
the narrator carries any step not covered by a mentor. Short, friendly, no jargon.

1. **Select a unit** — Mother Heslop: "Tap a soldier's banner to choose them. Every hand counts today."
2. **Move** — Mother Heslop: "Move them onto the marked tile. Stand where the line needs standing."
3. **Height and jump** — Mother Heslop: "High ground is good ground. Jump the low wall to reach it."
   Narrator: "Steps cost more than flat ground. Jump clears one wall."
4. **Attack** — Mother Heslop: "Strike the soldier at the shrine. Fire answers a steady hand."
5. **Facing and back attacks** — Mother Heslop: "They face the way they stand. Strike from behind —
   their guard is open." Narrator: "A unit faces one way at the end of its turn. Back attacks hit harder."
6. **Turn order** — Mother Heslop: "The list shows who acts next. The quick move first. Plan around it."
   Narrator: "Speed fills the charge meter; the first to fill acts."
7. **Ability with charge time** — Mother Heslop: "Hold the ability. Great fires take time to gather —
   begin before you need it." Narrator: "Charged abilities start early and land later."
8. **Wait and facing** — Mother Heslop: "Rest where they stand, and turn them to face the threat.
   A watched door needs no fight." Narrator: "Wait ends a turn; facing decides what they can block."

## Ending

Chapter-end scene: S6 — The Road Back (see Scenes). The hook is planted there and repeated here:

- The band relights Ashvale's hearth with the reclaimed ember; the Freehearth charter declares
  "keepers, not owners"; the Hollow Warden's last words echo — *"Something older is waking."*
- Hook into Chapter 2: a second ember, held in a town the Compact never reached, answers the
  relit ember across the land — and something that slept beneath the First Fire wakes to the
  signal. The band sets out for the far towns before the Cindren Compact can answer.
- Final narrator line: "The fire is loose in the world. Now it must be kept."
