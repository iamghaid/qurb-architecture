# Qurb · How it works

An interactive 3D walkthrough of how **Qurb (قُرب)** works — from a person's tap, through the app, the edge, the server and the database, and back out as a result.

- **Tour:** seven stages, one per layer, input → output.
- **Scenarios:** watch a request travel through the real architecture: sign in, join a circle, recitation mistake → revision plan, teacher absent → volunteer, register + email verification, live updates.
- Click any block to see what it does and where it lives in the code.
- English and Arabic (RTL).

Built with [Three.js](https://threejs.org) (WebGL, bloom post-processing, CSS2D labels), [GSAP](https://gsap.com) and [Vite](https://vite.dev).

```bash
npm install
npm run dev     # local preview
npm run build   # static build in dist/
```

Content lives in `src/data.js` (layers, nodes, links, tour stages, scenarios); the scene is in `src/main.js`.
