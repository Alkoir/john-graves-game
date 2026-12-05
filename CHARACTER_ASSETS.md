# Character models and hit effects

## Modern tactical character set

The Deathmatch bots use the Gobkit Free Character Pack Vol.22, a set of eight rigged modern tactical character models:

- AssaultTeamLeader
- BlackOpsOperator
- ConvictCommando
- DropZoneParatrooper
- FieldRadioOperator
- FrontlineRifleman
- GhillieSniper
- NightReconScout

Each model is loaded from its published GLB URL and distributed deterministically across bot spawn order. The pack manifest identifies the assets as rigged GLB models with Idle, Walk, Run, Death, Hit, Attack and Special clips at 30 FPS. The publisher marks the pack CC0 1.0; commercial use and modification are permitted without attribution.

Source and licence:
- https://gobkit.com/api/free
- https://gobkit.com/freebies/human022/gobkit-human022-pack.zip

These are low-poly tactical placeholders for the first visual integration pass, not final high-detail character art. Review their appearance in the actual arena before treating the set as final.

## Runtime loading

- `characters.js` uses Three.js `GLTFLoader`, `AnimationMixer` and `SkeletonUtils.clone`.
- Each model URL is fetched once and cached; each bot gets its own skeleton-aware clone and independent mixer.
- Materials are converted/cached once per source material instead of creating a separate material set for every bot.
- The procedural character is retained as a fallback if a GLB fails to load.
- On successful GLB load, fallback geometry/material GPU resources are disposed.
- Non-looping clips (Death, Hit, Reload and Special) are configured as one-shot actions; death holds its final pose.
- `window.DEAD_ANGLE_CHARACTER_ASSETS` can override individual model URLs by key: `assaultLeader`, `blackOps`, `commando`, `paratrooper`, `radioOperator`, `rifleman`, `sniper`, `recon`, or the shared `guard` fallback key.

The pack is externally hosted at Gobkit for this integration pass. For a final release, bundle verified GLB files locally in the repository or a stable asset host so the game does not depend on a third-party runtime URL.

## Hit feedback

`enemies.js` retains the existing hit reaction and death state machine. GLB Hit and Death clips are used when available; procedural flinch/fall remains the fallback if a model fails to load or lacks the relevant clip.

## Important validation still required

The models are integrated in code, but the browser build must still be visually tested for:
- correct scale and ground contact;
- facing direction;
- animation transitions and death pose;
- material brightness under arena lighting;
- performance with 16 simultaneously loaded bots.
