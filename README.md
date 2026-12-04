# Supershot

Try it at: https://supershot.relay-mustafas22.workers.dev

WebGL (Three.js) arena FPS with an early-2000s military look. PC + mobile.
- 5 operations (10 kills on level 1, +5 per level, loops harder after 5), credit economy, explosive barrels, pickups
- 11 guns (M9, Desert Eagle, MP5, P90, M4, AK-47, M60, 870, AA-12, SVD, bolt sniper) with COD-style attachments: optics, muzzles, barrels, underbarrels, mags, stocks
- 3D armory showroom: rotate the gun, buy attachments, build a 4-gun loadout
- Ballistic bullets (gravity, muzzle velocity), physical brass/shotgun shells and dropped magazines
- Camera: head bob, lean (Q/E), sway, breathing, motion blur, recoil
- Enemies: IK-posed humanoids with gait/aim/reload/death animation; A* pathing, vision cone, cover/peek, flanking, squad barks
- Old-school dossier UI: compass, CRT radar, bullet-pip ammo counter
Deploy: `npx wrangler deploy`
