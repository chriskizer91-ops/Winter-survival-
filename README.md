# Herdfall

A calm survival and hunting game about a wooden outpost of twenty people in an Ice Age that never ended.

**To play:** open `herdfall.html` in Chrome (made for a phone held sideways; a computer works too with WASD + mouse). It is one self-contained file and needs no internet.

## For reviewers

`herdfall.html` is generated. Edit the sources and rebuild:

```bash
python3 build.py
```

| Folder | What is in it |
| --- | --- |
| `src/shell.html` | The page: all CSS and the HUD/menu markup. |
| `src/vendor/` | Parts copied out of *Till the Thaw* (three.js r160, sound, sky, forest, elk, people, dogs, sled, pixel art, the aimed-shot model). Lightly patched where marked `HERDFALL`. |
| `src/img/` | Three pictures: title backdrop, rifle overlay, the elk for the thanks card. |
| `src/game/` | The game itself, one file per system, loaded in name order. |

The game files, in order:

1. `01_util.js` — small helpers, safe storage.
2. `02_data.js` — the twenty people (skills, rifles, words of thanks), heroes, animals, costs.
3. `03_state.js` — the save state `G` and save/load.
4. `04_valley.js` — the map: lake, river, bay, ice thickness, trees.
5. `05_sim.js` — weather and the daily round at dawn (heat, food, drying, tanning, woodcutting, the land remembering).
6. `06_ui.js` — HUD, panels, touch input.
7. `07_sprites.js` — pixel sprites for the fort.
8. `08_fort.js` — the 2D fort: people walking their jobs, buildings, build mode.
9. `09_panels.js` — every menu and report screen.
10. `10_night.js` — nights at the wall.
11. `11_world3d.js` — the 3D scene.
12. `12_wild.js` — the 3D day out: herd, tracks, cold, ice, fire, felling, bear, wolves, mammoths.
13. `13_hunt.js` — aiming, breathing, the shot, the thanks, dressing the animal.
14. `14_game.js` — modes, the gate transitions, the main loop.
