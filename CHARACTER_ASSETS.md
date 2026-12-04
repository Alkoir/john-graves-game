# Character models and hit effects

## Runtime character loading

`characters.js` now supports rigged GLB characters through Three.js `GLTFLoader` and `AnimationMixer`. The same GLB is fetched once and cloned with `SkeletonUtils.clone` so each NPC keeps an independent working skeleton.

Enemy model selection:
- `window.DEAD_ANGLE_CHARACTER_ASSETS.guard` overrides the default URL.
- If no override is supplied, the prototype uses the CC0 Gobkit Rifleman model:
  https://gobkit.com/freebies/human004/Rifleman.glb
- If the GLB request fails, the procedural guard remains visible.
- The loader maps `Idle`, `Walk`, `Run`, `Hit` and `Death` clips case-insensitively.

The Gobkit character pack is marked CC0 1.0 by its publisher and includes rigged low-poly characters with named animation clips. The Rifleman is a prototype placeholder, not a historically accurate 1919 uniform. Replace it with a period-appropriate model when one is selected and checked.

To override the guard model before `game.js` loads:

```html
<script>
window.DEAD_ANGLE_CHARACTER_ASSETS = {
  guard: "https://your-host/guard.glb"
};
</script>
```

The GLB must be CORS-enabled, contain a skinned humanoid rig, and preferably include clips named Idle, Walk, Run, Hit and Death. Use a same-origin GitHub Pages asset path when possible to avoid third-party availability and CORS problems.

## Hit feedback

`decals.js` uses fixed-capacity pools:
- surface impact marks;
- blood decals in a separate InstancedMesh;
- debris/blood droplets in one Points buffer.

No Mesh, PlaneGeometry or CanvasTexture is created per hit. The pools are cleared and disposed with the scene.

`enemies.js` adds a directional hit flinch and a timed fall for procedural guards. If a GLB has a Death clip, its animation is used instead of the procedural fall.

## License and art-direction note

The default Gobkit Rifleman is CC0 according to the pack manifest, but its modern soldier design is only a temporary prototype. Do not describe it as a WWI/1919 character. A proper 1919 replacement should use period clothing (greatcoat, puttees, boots, field cap/helmet appropriate to the fictional faction) and have its own verified license.
