# Wajiha's Town

*In this town, no one works, huss huss huss.*

**[Visit the village](https://christmas-town-jade.vercel.app)** (best in Chrome on a laptop or desktop)

A full-screen 3D Christmas village in the snow, seen from above like a model village. It is built with [Three.js](https://threejs.org), plain JavaScript and [Vite](https://vite.dev). Every house, person, car and tree is modelled in code.

## Run it

You need a recent version of [Node.js](https://nodejs.org).

```sh
npm install
npm run dev
```

Then open the link it prints, usually http://localhost:5173. It is designed for Chrome on a laptop or desktop.

`npm run build` makes a version for the web in `dist`.

## What's in the village

- An opening where the town drops into place block by block, starting in daylight and ending at night
- Day and night, with a moon, stars, glowing windows and strings of coloured bulbs
- Santa's sleigh, which drops presents down chimneys and lands by his workshop
- People walking, chatting, skating and sleeping in deckchairs
- Vintage cars and pick-ups, a train, and a cable car up the mountain

## How to play

| Do this | What happens |
| --- | --- |
| Drag | Turn the view |
| Click anywhere | Zoom to that spot |
| Click a building | See its name and a line about it |
| Drag a person or car | Pick them up and throw them; they get up and carry on |
| **Take the tour** | Visit the sights one by one |
| **Take a walk** | Walk with the arrow keys or WASD, and hold Shift to run |
| **Ride with Santa** | Follow the sleigh |
| **Day / Night** | Change the time of day |
| **Replay** | Watch the opening again |
| Esc | Stop what you're doing, or skip the opening |

The bar at the bottom hides while the mouse is still. Move the mouse to bring it back.

## Checks

```sh
node scripts/check-planes.mjs   # no two flat faces share a plane, which would flicker
node scripts/check-blocks.mjs   # falling blocks never pass through each other
node scripts/check-town.mjs     # people, cars, train and sleigh keep clear of each other
```
