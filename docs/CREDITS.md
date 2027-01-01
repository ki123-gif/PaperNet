# Sources and notices

- The 0.8.0 desktop uses original geometry, textures and lighting in `app/src/rig.ts` with Three.js, RoundedBoxGeometry and BufferGeometryUtils. A local Chromium render produced 15 computer views and one switch image in WebP format. The same model files support the offline lab and the home page when WebGL is unavailable. The new demo is a Playwright recording of the app with English captions, a scripted pointer and a labeled synthetic camera stream. The QR cover below belongs to the earlier public version.

- The 0.7.0 showcase uses a local Playwright recording, a scripted pointer and the synthetic marker fixture in `app/e2e/cards.ts`. It displays the planned College/University division and labels the synthetic sequence. FFmpeg added the English caption strip and encoded silent H.264 video. The interactive home page redraws the project’s three marker grids on a canvas. The campus grade server is an original inline SVG. The cover uses the running interface and a QR code generated locally with the QRCode implementation bundled with npm’s qrcode-terminal.

- The 0.4.0 walkthrough is an automated Playwright screen recording of the local virtual desk. The pointer indicator, English captions and caption strip were added for the demonstration. FFmpeg encoded the video with no audio. The older short clip shows version 0.2.0.

- Project input and visual direction came from the PaperNet M0 handoff, its execution brief and the supplied reference. The product screenshots are captures of the implemented app.
- Computer cases, vents, keyboards and screens are built in code from geometry. PaperNet uses a custom SVG mark, native CSS, SVG and system fonts. The printed card patterns come from the M0 vocabulary. No external photograph, music, hosted font or downloaded 3D model is used in the application.
- Runtime dependencies include React, React DOM, Scheduler and Three.js including RoundedBoxGeometry. Their installed licenses are embedded in the built HTML by `app/tools/notices.mjs`.
- Development tools include TypeScript, Vite, vite-plugin-singlefile, Vitest, Playwright, Chromium and Prettier. The PDF was generated from the application's print CSS in Chromium. Poppler was used for the PDF check. FFmpeg encoded the silent virtual walkthrough. The version lock for the application is `app/package-lock.json`.
- The project owner has not selected a distribution license for the original project code. The attribution above describes third-party components. Check permissions, AI disclosures and the final file list before public release.
