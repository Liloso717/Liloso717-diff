# Iron Meridian

A phone-first 3D war game built with three.js (r187, bundled as `three.r187.min.js`). Plain scripts, no build step.

## Play
Open `index.html` through any static web server, or enable GitHub Pages (Settings → Pages → branch `main`, folder `/`).
On a phone, open the page and use "Add to Home Screen" for a full-screen install.

## Run locally
    python3 -m http.server 8000

then visit http://localhost:8000 .

## Texture credits

Ground, rock, concrete, bark, leaf and roof photos: [Poly Haven](https://polyhaven.com), CC0 (public domain). Packed sheets are in `tex/`; the game loads them from `surfdata.js`.

Soldier model: made with Tripo 3D on YouArt for this game (`soldierdata.js`), rigged in `soldier.js`.

Biggs (hero): made with Nano Banana 3 and Tripo 3D on YouArt (`herodata.js`), rigged in `hero.js`.

Tank: made with Tripo 3D on YouArt (`tankdata.js`), turret and recoil in `tank.js`.

Troop truck and fighter jet: made with Tripo 3D on YouArt (`vehdata.js`), wheels, bed and missiles in `rigs.js`.

Gunship, dropship, speeder, walker and destroyer: made with Tripo 3D on YouArt (`vehdata2.js`), moving parts in `rigs2.js`, the ship put together in `navy.js`.
