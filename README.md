# Supershot

Try it at: https://supershot.relay-mustafas22.workers.dev

WebGL (Three.js) arena FPS with an early-2000s military look. PC + mobile.
- 5 operations (10 kills on level 1, +5 per level, loops harder after 5), credit economy, explosive barrels, pickups
- 11 guns with animated first-person arms (M9, Desert Eagle, MP5, AKS-74U, M4A1, AK-47, M249, Remington 870, Saiga-12, SVD, M24) with COD-style attachments: optics, muzzles, barrels, underbarrels, mags, stocks
- 3D armory showroom: rotate the gun, buy attachments, build a 4-gun loadout
- Ballistic bullets (gravity, muzzle velocity), physical brass and shotgun shells
- Camera: head bob, lean (Q/E), sway, breathing, motion blur, recoil
- Enemies: motion-captured soldiers with aim, reload and death animation; A* pathing, vision cone, cover/peek, flanking, squad barks
- Full-screen menus over the live map, mission select, settings (sensitivity, field of view, volume), and a HUD with a compass and a minimap that shows real cover
Deploy: `npx wrangler deploy`

Models, textures and sounds are by other artists: see [CREDITS](public/CREDITS.md).
