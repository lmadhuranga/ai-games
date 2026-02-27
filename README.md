# AI Games - Car Game

This repository contains a playable browser car game with automated Playwright control and live frame broadcast over WebSocket.

![Car Game Screenshot](./screenshots/car-game-win.png)

## Project Layout

- `car-game/` - game source, scripts, and outputs
- `car-game/index.html` - main game page
- `car-game/game.js` - game logic (canvas)
- `car-game/live_ws_server.js` - WebSocket frame broadcast server
- `car-game/viewer.html` - live stream viewer page

## Prerequisites

- Node.js (tested with Node 20)
- npm
- Python 3 (for static web server)

## Install

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm install
```

## Run the Game

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm run serve
```

Open: `http://127.0.0.1:4173`

## Live WebSocket Broadcast (Watch Bot Playing)

1. Start game server:

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm run serve
```

2. Start websocket server:

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm run ws:server
```

3. Open viewer:

`http://127.0.0.1:5050/viewer`

4. Start automated play stream:

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm run ws:play
```

## Controls

- Move: `Left/Right` arrows or `A/D`
- Boost: `Space`
- Fullscreen toggle: `F`
- Exit fullscreen: `Esc`
