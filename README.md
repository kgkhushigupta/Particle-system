# 🌌 PARTICLX — 3D Particle System
**Cognifyz Internship Project · Tasks 1–4**

---

## 📁 Project Structure

```
particle-system/
├── server.js              ← Task 1: Node.js + Express server
├── package.json
├── routes/
│   └── index.js           ← Task 1: Server endpoints + validation
├── views/
│   └── index.ejs          ← Task 1: EJS server-side rendering
└── public/
    ├── css/
    │   └── main.css       ← Task 2+3: Inline styles + responsive
    └── js/
        ├── particles.js   ← Three.js engine (6 templates)
        ├── controls.js    ← Task 2+4: Validation + DOM manipulation
        ├── camera.js      ← Gesture tracking (webcam)
        └── app.js         ← Bootstrap + event wiring
```

---

## 🚀 Setup & Run

```bash
# 1. Install dependencies
cd particle-system
npm install

# 2. Start server
npm start
# → http://localhost:3000

# Development (auto-restart)
npm run dev
```

---

## ✅ Task Coverage

| Task | Feature | Where |
|------|---------|--------|
| Task 1 | HTML structure with forms | `views/index.ejs` |
| Task 1 | Node.js + Express server | `server.js` |
| Task 1 | Server-side endpoints | `routes/index.js` |
| Task 1 | EJS server-side rendering | `views/index.ejs` |
| Task 2 | Complex forms & interactions | `views/index.ejs` |
| Task 2 | Client-side JS validation | `controls.js` |
| Task 2 | Server-side validation | `routes/index.js` |
| Task 2 | Temporary server storage | `routes/index.js` |
| Task 3 | Multi-section layout | `main.css` |
| Task 3 | CSS animations/transitions | `main.css` |
| Task 3 | Bootstrap responsive UI | `index.ejs` |
| Task 4 | Complex validation rules | `controls.js` |
| Task 4 | Dynamic DOM updates | `controls.js` + `app.js` |
| Task 4 | Client-side routing | `app.js` |

---

## 🎮 Features

- **6 Particle Templates**: Sphere, Saturn, Web, People, DNA, Galaxy
- **Real-Time Controls**: Count (100–30K), Speed, Size, Color modes
- **Gesture Tracking**: Webcam-based motion detection
- **Mouse Interaction**: Hover to push, click for mini-explosion
- **Preset System**: Save/load configs via server API
- **HUD Display**: Live FPS, particle count, mode status
