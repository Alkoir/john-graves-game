# Asset sources

## Runtime first-person weapons

The game loads three standalone GLB models through Three.js GLTFLoader. Models are served from the provider's immutable, CORS-enabled CDN and remain optional: the procedural meshes are retained as a fallback.

| Slot | Asset | CDN model | Details |
|---|---|---|---|
| Pistol | [Service pistol](https://3dassets.dev/assets/fps-weapon-set-and-firing-range-service-pistol-e6a0f894) | https://cdn.3dassets.dev/assets/19434/v1/model.glb | 10,024 triangles; magazine and slide clips |
| Rifle | [Bolt-action precision rifle](https://3dassets.dev/assets/fps-weapon-set-and-firing-range-bolt-sniper-b3944481) | https://cdn.3dassets.dev/assets/19438/v1/model.glb | 10,560 triangles; walnut furniture; stock/bipod clips |
| Shotgun | [Pump shotgun](https://3dassets.dev/assets/fps-weapon-set-and-firing-range-pump-shotgun-2eb64e5c) | https://cdn.3dassets.dev/assets/19439/v1/model.glb | 9,984 triangles; wood furniture; open/close clips |

All three models are CC0 1.0 according to their asset pages. The provider reports that these models were AI-generated. They are detailed test assets, not historically accurate Luger P08, Gewehr 98 or period shotgun replicas. Replace them with historically specific models before calling the weapon art final.

The loader fits each model to a first-person length, points its +Z forward axis toward the camera's -Z view direction, and keeps the procedural model visible until the GLB has loaded successfully. If the CDN or loader fails, the fallback remains available.

## Runtime sound effects

- **SFXMint — FPS Shooter Sound Effects Pack**: https://sfxmint.com/sets/fps-shooter
- License: CC0 1.0 Universal; the provider states that hotlinking is welcome and CORS is enabled.
- The game loads these MP3s after the first user gesture: gunshot, shotgun, cocking, reload, dry fire, casing, bullet impact and ricochet.
- Synthesized Web Audio sounds remain as fallbacks if a remote sample fails to load.
- The provider states that the clips are AI-generated or procedurally synthesized and checked individually; they are not presented as authentic field recordings.

## Historical model candidates (not yet integrated)

- [Luger P08 by FSkala](https://sketchfab.com/3d-models/luger-p08-69887ff0094d40c285474591900112fb) — 25.2k triangles, CC BY-ND. Requires attribution; no derivatives are permitted by that licence, so it is not suitable for modifying/rigging without checking the licence terms.
- [MP-18 by Janovich](https://sketchfab.com/3d-models/german-mp-18-ww1-940ba59073e843de84b8cc888e31e9a6) — 8.1k triangles, CC BY; requires attribution.
- [MP-18 by Charlie Tinley](https://sketchfab.com/3d-models/mp-18-submachine-gun-ww1-86d89a53ca204354a362dae4865c7f70) — 32.4k triangles, CC BY; requires attribution.

Sketchfab candidates are listed for art direction only. They have not been downloaded or bundled into this repository.
