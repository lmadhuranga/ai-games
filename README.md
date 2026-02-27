# AI Games

This repository is a workspace for multiple browser-based game projects.

Current games:
- `car-game/` - lane-driving car game with Playwright automation and WebSocket live viewer

![Car Game Screenshot](./screenshots/car-game-win.png)

## Repository Layout

- `car-game/` - first game project
- `screenshots/` - shared screenshots used in docs

As more games are added, each game should use its own folder (for example: `space-game/`, `puzzle-game/`, etc.).

## Car Game Quick Start

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm install
```

Run local game:

```bash
npm run serve
```

Open:
- Game: `http://127.0.0.1:4173`

## Car Game Live Bot View (WebSocket)

1. Start game server:

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm run serve
```

2. Start WebSocket broadcast server:

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm run ws:server
```

3. Open viewer:

`http://127.0.0.1:5050/viewer`

4. Run automated play stream:

```bash
cd /Users/lmadhuranga/Desktop/Coding/ai-games/car-game
npm run ws:play
```
