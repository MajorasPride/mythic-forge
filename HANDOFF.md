# Mythic Forge — Handoff (updated Nov 30 2026, noon; live page unchanged since Nov 23, new work is on `backup`)

Read this first in a new chat. The full plan, rules and log are in PLAN.md.

## Where things are
- Live app: https://majoraspride.github.io/mythic-forge/
- Repo: MajorasPride/mythic-forge (GitHub Pages serves the main branch). Never his real name anywhere public.
- His PC copy (in his Personal Claude folder, under mythic-forge) is a plain folder, NOT a git clone, and is behind GitHub since Nov 23. GitHub is the truth. Sync it only when he connects that folder.
- The old Mythic Forge (creatures, 70 bodies) lives in the titan-clash repo under myth-forge/. This repo is the fresh start (mechs first).

## On the `backup` branch, NOT live yet (Nov 30)
All 9 items of his build list are now built. Today: item 7 More moves and item 9 Sounds. Main (the live page) is unchanged since Nov 23. Merge to main only when he says (Push Day, Mondays 8 AM).
- moves.js: Hit, Block, Jump, Knockdown, Dash, Sidestep, Roll. Key poses typed in code (no Blender), same angle rules as the stances. Each plays once then returns to Idle; Block holds. MF_MOVES.ground() + settle() run every frame while one plays and put the lowest point of the mech (weapons, shoulder weapons, backpack included) on the floor, plus the key's "air". index.html calls MF_MOVES.init / ready / ground / settle and reads has / returns / cues.
- sound.js + zzfx.js (ZzFX 1.4.0, MIT): stomp, thud, whoosh, boost hiss, servo whir, all made in code (RECIPE in sound.js). Driven by what the mech does each frame (foot down, body hits floor, fast hand, joints turning), so every move and his own moves get sound. Speaker button top right on the phone; setting saved in 'mf-sound'.
- Phone: the moves are one swipe row (#moves), tools row unchanged. Bar is 108px tall with 11 moves.
- index.html: the per-frame code is now function tick(dt) (bots call window.__mf.tick); the mixer is forced to write every joint every frame (three.js 0.170 internals, see the comment in tick) so frozen / held frames keep their pose and hip height.
- Stance by move: the 7 new moves use Ready, never widen the feet; Block + shield = shield up in front (BLOCK_SHIELD); Roll = weapon held out to the side (ROLL_HOLD).
- NOT checked by Claude: how the moves look and how the sounds sound (no screenshots rule, numbers only), a real phone and real S Pen. He has to play it: keep / change / cut, then the "why does it work" answer (PLAN.md questions M1-M5 + WHY).

## What is live
Standard mech frame + moves (idle, walk, run, punch), Body presets + sliders, Build (body parts for every spot, backpack, weapons, stances), Details, Part Maker, Starter mechs, Random, and since Nov 23: Paint, the Hero + Walker part sets, and Photo mode.

## Hero + Walker sets (live Nov 23)
Made in Blender from code with his own Mech Kit builder: tools/blender/parts_all.py (pip install bpy, then python3 parts_all.py writes models/parts_all.js). Hero = Gundam-style (10 parts), Walker = walking tank (11 parts incl. the Rotary cannon arm from his mech picture). Two starter mechs, Hero and Walker, are first in the Starter list, so starter numbers moved by 2. He has not given feedback on them yet.

## Stance by move (his rule, live Nov 23, first pass)
"Each stance has to be appropriate to its moves." Idle = the picked stance. Walk = Relaxed carry if the weapon has one, else Ready. Run = Ready. Punch = Ready and the free hand punches (mirrored clip punch_L when only the right hand holds a weapon). Action poses only on Idle. Code: moveNow / modeNow / moveFor in index.html. Not done yet: a real attack per weapon type, a carry for every weapon, blending between stances.

## Pose + my own moves (live Nov 23, first version)
pose.js. Pose button: tap or pick a joint, Bend / Twist / Tilt sliders, Mirror, frames row (each frame is a pose), Play, Loop, Speed, Save move. A saved move gets a star button with the moves and is in Photo mode; one frame = a held pose. Saved in 'mf-mymoves'. Stances are off while posing and during his own moves. index.html calls MF_POSE.init / ready / setOpen / apply and reads MF_POSE.frozen / busy. Next ideas: IK (drag a hand), planted feet, easing, copy frames from built-in moves, export to Titan Clash.

## Camera (fixed Nov 23 from his real phone screenshots)
Frames the real outline: mechBounds / frameDist / focusSpot / viewAll in index.html. Whole view centres on the outline; a picked spot frames that part; tapping empty space or pressing a move steps back to the whole mech.

## Photo mode (live Nov 23)
photo.js. Photo button: freeze any move on any frame, stance, camera angles, lens, 7 backdrops, 3 lights, floor grid, Save picture / Share. index.html calls MF_PHOTO.init and reads MF_PHOTO.frozen.

## Paint (went live Nov 23)
Files: paint.js (all paint code), materials.js (379 skins, from the old forge), textures-bark.js (bark photos, Lynocs CC0). index.html calls MF_PAINT.init / dress / setOpen / frame.
Paint button, 5 tabs:
- Brushes: Color, Spray, Blotch, Fill, Gradient, Blend, Wear (worn edges, dirt, rust, scorch), Eraser, Pick colour. Paints with a colour or a skin, Glow paint, Both sides (off by default), Undo, swatches.
- Skins: colour scheme + My colours, skins on a whole colour slot, the picked part or marked parts.
- Mark: mark parts, fill marked, saved groups, paint by number, layer list (remove / bring to top).
- Decals: text, hazard stripes, stripe, star, chevrons, arrow, warning, roundel, bolt, cross.
- Light +: elements (skin + glow + grown bits), brightness, glow, night preview.
How it works: a piece is split finer the first time it is painted; paint lives in its points; brushed skins are see-through copies with a mask (4 per piece). Saved on the phone in 'mf-paint2'. Paint and decals leave when a different part goes in that spot; skins on a spot stay.
Phone layout: one scrolling bottom row, moves hide while painting, short panel, camera steps back so the mech sits above an open panel.

## Phone first (his rule, Nov 23)
He uses the phone mostly (Galaxy S23 Ultra). Every screen has a phone layout under 600px wide: tools row + moves row at the bottom, camera buttons behind the camera button (top right), short panels with rows that swipe sideways, part choices in one swipe row. The camera frames the mech in the free part of the screen (fitDist + coverPx in index.html). Root bug fixed Nov 23: the canvas used to go on the page wider than a phone, which made the phone lay the app out as a wide zoomed-out page; keep renderer.setSize before the canvas is added, and keep the pixel ratio cap of 2. Every control is finger-sized (44px) and named for screen readers; measured with the ux-ui-audit probes (226 controls, 0 too small, 0 unnamed, 0 contrast failures). For phone / UI work use the skills modern-web-guidance + ux-ui-audit, then the phone bot. He sent real phone screenshots Nov 23 9am: the layout fits (two button rows, panel, mech above). His complaint then was the camera, fixed the same morning; he has not confirmed the fix yet.

## Bots (run before pushing)
- python3 tools/bot/phone_bot.py -> must say ALL OK (every push)
- python3 tools/bot/moves_bot.py -> must say ALL OK (moves, sounds, bottom rows; 63 checks, finger + pen taps, 5 body shapes)
- python3 tools/bot/paint_bot.py index.html  -> must say ALL OK (paint or phone-layout changes)
- python3 tools/bot/weapon_bot.py standard:0 heavy:1 brawler:4 squat:9 sleek:5 scout:6 -> 0 clips, 0 floating (anything that moves or holds parts; body:starter number, 0 = Hero, 1 = Walker)
- python3 tools/bot/shoulder_bot.py standard heavy -> all OK
They need playwright + chrome and three.js 0.170 at /tmp/t/node_modules/three (npm i three@0.170.0 in /tmp/t).
Last run Nov 30 noon on `backup`: moves ALL OK (63), phone ALL OK, paint ALL OK, weapon 25/25 clean on all six bodies above (12 moves each), shoulder 72/72 ok on both.

## Pen data (added Nov 27, docs only)
PEN.md has his real S Pen numbers, measured Nov 9 with DataBud's Tester Lab: pressure, tilt, hover, side button, speed, accuracy, and what each means for Mythic Forge. Biggest one: his normal drawing only reaches about half pressure, so brushes must treat about 0.55 as full. Pen support itself is NOT built; the floors are in PLAN.md Add-ons. This sits on the `backup` branch; merge it into main on a Push Day (Monday) with his OK.

## Branches (his rule since Nov 24)
During the week push to `backup` only; main (the live site) gets one merge on Push Day, Mondays. Since Nov 30 `backup` holds real app changes (items 7 + 9, see the next section).

## Next up, in order
0. His notes on the Nov 30 moves + sounds (M1-M5 in PLAN.md), fix what he names, then merge `backup` to main on a Push Day when he says.
1. His feedback from the real phone: is the camera still 'weird', Pose + his own moves, paint, the Hero + Walker sets, Photo mode.
2. Stances: weapon attacks per weapon type (so Punch fits the weapon), a carry for every weapon, then the older notes (Relaxed shield closer, two sabers crossing). (Bazooka is done: it rests just above the shoulder part, level, clean on six bodies.)
3. Second pass on the sets from his notes; more variants per spot (his kit rule: think more than 3).
4. After item 7: weapon attacks per weapon type, sidestep left / right, turn in place.
Parked ideas (Add-ons in PLAN.md): emblem editor, share codes, part scale / hide sub-pieces, diorama with several mechs, paint presets, Part Maker upgrades, more decals, bits slider, bloom + floating effects.

## Open questions for him (also at the bottom of PLAN.md)
- M1 The 7 new moves: keep / change / cut each (e.g. Roll looks like a headstand, Jump higher, Knockdown stays down)?
- M2 Sidestep: always right and back, or left / right in turn, or two buttons?
- M3 Sounds (never heard by Claude): which are wrong, volume slider, servo whir on or off by default?
- M4 Sound Lab screen to tune sounds: Add-on or not needed?
- M5 Merge `backup` to main after his notes (default) or sooner?
- WHY: why does one Knockdown lie flat on both a Squat and a Scout mech?
- N1 Pen support: build the pen floors next or after paint feedback? Which side-button action first (eraser, pick colour, undo)? (Default: test readout, pressure, ignore palm first.)
- A1 Pose + my own moves: what next (drag a hand / IK, planted feet, easing, copy from Walk, send to Titan Clash)?
- S3 Stance by move: are walk = carry low, run / punch = ready, free hand punches the right calls? What should Punch do for each weapon?
- S1 What looks off on the Hero + Walker sets?
- S2 Is the bazooka's new resting spot what he meant by 'flatter on the shoulder'?
- P1 What should change in paint after he tries it on the phone?
- P2 Keep the one-row phone layout? (default yes)
- P3 Joint caps follow the scheme's joint colour now. Keep? (default keep)
- P4 Which decals next? e.g. kill marks, squad logo, his own picture, glowing decals.
- P5 Element bits: 10-16 per part ok, or a "how many" slider?

## His rules that matter here
- Phone first: every screen must work on the phone; run the phone bot before every push (Nov 23).
- Every stance must fit the move being played (Nov 23).
- Go through changes with him before pushing; build together, floor by floor; show which skills are used.
- Don't rebuild the wheel: check free open-source first (MIT / Apache / BSD / CC0 only), credit in README.
- Check what he already has (Drive kits, project folders) before making or downloading assets.
- No screenshots or renders unless he asks. Links always clickable. Keep these docs up to date.
- Every build: his brief first, one 'why does it work' question after, he plays it and says keep / change / cut. Not Done until his notes are in.
- Skills: build-together, pro-3d-workflow, game-art, ponytail, karpathy-guidelines, repo-scout; phone / UI: modern-web-guidance, ux-ui-audit. Model: Opus for most work.
