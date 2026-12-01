# Qurb · How it works

An interactive 3D walkthrough of how **Qurb (قُرب)** works — from a person's tap, through the app, the edge, the server and the database, and back out as a result.

- **Six stations** on two lanes: the request leaves on the upper lane (People → App → Internet → Server → Data) and the answer returns on the lower one (Data → … → Result).
- **Each station** has an overview and a details tab with the real hosting facts (Vercel, Render · Frankfurt, Supabase · PostgreSQL 17.6 + PostGIS).
- **Data map:** all 33 tables in 8 groups with their columns, keys and links, searchable.
- **Seven scenarios** show the exact request, check, SQL and answer at every step, and which table is read or written.
- Arabic (RTL, default) and English. Font: Thmanyah.

The build spec is in [`SPEC.md`](SPEC.md).

Built with [Three.js](https://threejs.org) (WebGL, bloom post-processing, CSS2D labels), [GSAP](https://gsap.com) and [Vite](https://vite.dev).

```bash
npm install
npm run dev     # local preview
npm run build   # static build in dist/
```

Content lives in `src/data.js` (layers, nodes, links, tour stages, scenarios); the scene is in `src/main.js`.
