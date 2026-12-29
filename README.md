# Dev Kumar Chaubey · Portfolio

A small voxel world you can explore by clicking, with an optional developer shell.

**Live:** https://portfolio-red-theta-doxynn24kn.vercel.app/

## What it is

- **Two floating islands.** The home island holds About, Skills, Journey, Education and Contact. Project Isle holds eleven structures, one per project.
- **Two ways to explore.** Click buildings, labels or the bottom bar; or open the shell and type `help`. Everything is reachable either way.
- **No frameworks, no build step, no image assets.** Every building is described block by block in code and drawn on a canvas, so the whole site is a few small files.

## Files

| File | What it does |
| --- | --- |
| `index.html` | Page structure |
| `css/style.css` | All styling |
| `js/data.js` | **All content.** Edit this to change projects, skills, links |
| `js/voxel.js` | Tiny isometric voxel engine |
| `js/world.js` | The islands and every building |
| `js/scene.js` | Camera, input and animation |
| `js/panels.js` | What each place shows |
| `js/shell.js` | The terminal |
| `js/main.js` | Routing and wiring |

## Run locally

The site uses JavaScript modules, so open it through a local server rather than by double-clicking the file:

```
python -m http.server 8000
```

Then visit http://localhost:8000.

## Shell commands

`help` · `about` · `skills` · `projects` · `project 3` · `journey` · `education` · `certs` · `contact` · `resume` · `open skills` · `world` · `clear`

## Certificates and music

- `certs/` holds every certificate as a page image, so each one opens in the in-app viewer (`js/viewer.js`) with zoom, pan, rotate, fit and fullscreen. Nothing opens in a new tab.
- `js/music.js` synthesises four original ambient tracks with the Web Audio API. There are no audio files, and sound only starts when a visitor presses play.
- Shell: `certs` lists the certificates, `cert 3` opens one.

## 3D and 2D views

- `js/world3d.js` draws the voxel world in real 3D with plain WebGL (no libraries): baked sunlight, block shadows and corner shading, an orbit camera, WASD movement and click-to-open buildings.
- `js/scene.js` is the 2D isometric drawing of the same world. It is used when WebGL is not available, and anyone can switch to it from **Display**.
- **Display** also holds graphics quality (High or Low), the animation switch, the controls card and a guided tour.
- Places: Spawn House (About), Coding Tower (Skills), Project Island (Projects), Achievement Hall (Journey and certificates), Knowledge Library (Education), Communication Hub (Contact).
