# Asset sources

## Runtime weapon prototype

- **Service pistol (temporary GLB integration test)** — [3DAssets.dev, FPS Guns and Shooting Range](https://3dassets.dev/packs/fps-weapon-set-and-firing-range)
- Direct GLB: https://cdn.3dassets.dev/assets/19434/v1/model.glb
- License: CC0 1.0 Universal.
- The asset is AI-generated and tagged as modern. It is used only to validate the GLB loading and animation pipeline; it is **not** the final historically accurate 1919 sidearm.
- Available animation clips: `magazine-open`, `magazine-close`, `slide-open`, `slide-close`.

The game keeps its procedural pistol as a fallback if the remote GLB or its loader cannot be reached.

## Runtime sound effects

- **SFXMint — FPS Shooter Sound Effects Pack**: https://sfxmint.com/sets/fps-shooter
- License: CC0 1.0 Universal; the provider states that hotlinking is welcome and CORS is enabled.
- The game loads these MP3s after the first user gesture: gunshot, shotgun, cocking, reload, dry fire, casing, bullet impact and ricochet.
- Synthesized Web Audio sounds remain as fallbacks if a remote sample fails to load.
- The provider states that the clips are AI-generated or procedurally synthesized and checked individually; they are not presented as authentic field recordings.
