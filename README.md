# PaperNet · VLAN Lab · 1.0.0 beta 1

**[Play v1.0 beta](https://ki123-gif.github.io/PaperNet/) · [Open the free lab](https://ki123-gif.github.io/PaperNet/PaperNet-Free.html) · [Open AR cards](https://ki123-gif.github.io/PaperNet/PaperNet-AR.html)** · [Print A4 cards](release/PaperNet-Cards.pdf) · [中文说明](STATUS.md)

## Free lab · 1.0 beta

**[Open the offline lab](release/PaperNet-Free.html)** · [27-second walkthrough in Chinese](docs/PaperNet-Free-Preview.zh.mp4) · [Mobile](docs/free-phone.png) · [Broadcast matrix](docs/free-matrix.png)

**Can C stop hearing A without changing either computer’s VLAN?** In the two-switch example, select **Compare changes**, then turn off **10** under **Allowed VLANs**. C loses the broadcast. Keep the filter and drag C to the left switch. C receives the frame again because SW1 can deliver it locally.

![A and C are on different switches in VLAN 10. The trunk allows VLANs 10 and 20.](docs/free-lab.png)

- Connect two to five computers to SW1 or SW2. A drop on the middle strip unplugs a cable. With a computer focused, use the left arrow, right arrow or Delete. You can also use the switch buttons.
- Choose the sender and step through the broadcast. The matrix explains each sender and receiver pair. Undo, redo and reset affect the current experiment.
- Select **Share** to copy a code. Select the question option to hide the receivers until the student answers. [Try a prediction](https://ki123-gif.github.io/PaperNet/PaperNet-Free.html#PN1-QA-12-11450) or enter `PN1-QA-12-11450` through **Share → Load a code**. B receives locally. C shares the VLAN but the trunk blocks it. D is in a different VLAN.
- A code contains the current ports, group IDs, sender, trunk settings and question mode. It excludes your answers and edit history. Codes work offline. On a deployed HTTPS site, the same code can be shared as a URL fragment.

Run `npm run build:free` in `app` for the standalone page or `npm run review:serve -- --port=4198` for the full package. Open `http://127.0.0.1:4198/PaperNet-Free.html`. To record the local example with Playwright Chromium and FFmpeg, run `node tools/rehearse-free.mjs` after building. The free lab is a Layer 2 teaching simulation with one loop-free trunk, three VLANs and no routing. It sends no real traffic. The [published file manifest](https://ki123-gif.github.io/PaperNet/version.json) identifies the app and the recorded walkthrough separately.

### AR cards · 0.9 beta

Open the [live AR desk](https://ki123-gif.github.io/PaperNet/PaperNet-AR.html) or [run it offline](release/PaperNet-AR.html). Try the sample cards without giving camera access. Switch to **Markers** to see the measured edges. Select A and turn it. Its model rotates, but C still receives A’s broadcast. Cover a card to pause the result. Reveal it, drag A across the line and send the broadcast again. Now only B receives it.

![Three model computers over the detected markers on the sample tabletop](docs/ar-desk.png)

[28-second preview in Chinese](docs/PaperNet-AR-Preview.zh.mp4) · [Marker outlines](docs/ar-markers.png) · [Mobile layout](docs/ar-phone.png) · [Camera field protocol](docs/FIELD-TEST.md)

For physical cards, use **Start camera** on localhost or HTTPS. Video processing stays on the device. The marker plane comes from four ordered corners. A pinhole camera with estimated focal length supplies model height. **Edge** reports the shortest side in the sampled image, in pixels. **Angle** is the projected top edge relative to image horizontal. If WebGL is unavailable, the overlay shows labels. Printed cards and real camera performance still need field tests.

From `app`, `npm run review:serve -- --port=4197` serves the beta at `http://127.0.0.1:4197/PaperNet-AR.html`. Use `npm run build:ar` to build just the AR page. Run `node tools/rehearse-ar.mjs` after that with Playwright Chromium and FFmpeg to record a Chinese walkthrough of the sample desk under `work`. The public 150-second walkthrough is for 0.8.0.

## The one-move challenge

**Can you move one card so only B hears A?** Send a broadcast across a miniature network, pause at a switch port and change the result with one move. Then try the same challenge with printed cards. Each card changes the VLAN assigned to one simulated switch port.

[150-second demo](https://ki123-gif.github.io/PaperNet/PaperNet-Showcase.mp4) · [English captions](release/PaperNet-Showcase.en.srt) · [Tests](docs/TEST-REPORT.md)

To play offline, keep the files in `release` together and open `index.html` in a browser. The [public version manifest](https://ki123-gif.github.io/PaperNet/version.json) lists the published files and their SHA-256 digests.

![Three model computers connected to a switch. A and C are in the blue VLAN and B is in the green VLAN.](docs/home.png)

## A 60-second tour

1. **Send broadcast.** Pause and select **Check B**. The switch received the frame from A in VLAN 10. It skips B in VLAN 20. Check C to see who receives the frame.
2. **Move B.** Now both B and C receive it. Reset and move A instead. Use a tap, drag a computer or focus it and press an arrow key. **Step through** the new result.
3. **Switch to Cards, then Scanner.** Cover C. The answer disappears until all three markers are stable for three samples. The detector reads the drawn pixels. The opening puzzle requires no camera.
4. **Try campus network.** Compare two ways of repairing the grade server’s network. Apply a change only when you are ready. Previewing costs no moves.

[Step by step](docs/desk-steps.png) · [手机界面](docs/mobile-home.png) · [Occlusion](docs/occlusion.png) · [Move preview](docs/campus-preview.png)

## Two moves. Different consequences.

After solving the first campus case, open **Review moves** and compare both orders. Both reach the shortest solution. The intermediate recipients of broadcasts from server B differ.

| First change | Start | After one change | After both changes |
| --- | --- | --- | --- |
| Move B to VLAN 10 | Guest E | Teacher A and student D | Teacher A |
| Move D to VLAN 20 | Guest E | Guest E | Teacher A |

The first order removes E sooner but introduces a new receiver. The second keeps E for one more step. Ask a student which order they prefer and what they are trying to prevent. The model covers a single switch and broadcast delivery. Server permissions and access to records are separate questions.

![The two orders as computed by PaperNet, alongside the learner’s own order](docs/campus-routes.png)

Try the other two campus incidents. A and B form the staff group, C and D form the student group, and E is the only guest. The engine checks every pair, so swapping the VLAN labels preserves a correct grouping. [Campus on mobile](docs/campus-mobile.png)

## Offline and evidence

Download the repository, keep the files in `release` together and open [index.html](release/index.html). The English and Chinese interface runs locally. The silent video has English captions and labels its synthetic camera input. Printed cards, real devices and learning outcomes still need field testing. For an unbiased first question, start with [the direct self-check](https://ki123-gif.github.io/PaperNet/PaperNet-Lab.html#self-check) before showing the home puzzle.

## Optional self-check

To start without seeing the lab's rule or an example, open [PaperNet-Self-Check.html](release/PaperNet-Self-Check.html) with `PaperNet-Lab.html` in the same folder. With a local server, link directly to `PaperNet-Lab.html#self-check` in the review package. For a trial, use this direct entry before showing the interactive home page or the demo. From the ordinary lab, select **Self-check** (the clipboard on narrow screens). Entering stops any camera stream. Leaving restores the previous virtual puzzle.

1. Choose I → II or II → I. Predict the receivers, choose a single port change and explain both decisions aloud.
2. Solve at least one practice puzzle. For a classroom trial, plan ten minutes and record the actual time. Practice gives immediate feedback. The two assessed starting layouts are excluded from the 14 practice puzzles.
3. Answer a different question. Both scores and explanations appear after the second submission. Only two correct decisions count as a fully correct question. A human observer can assess the spoken explanation separately.

The app counts whole seconds while the page is visible. It keeps answers in memory until exit or refresh. **Save results as CSV** downloads one paired record without names, recordings or timestamps. With consent, a facilitator can place original exports in a private folder and run `npm run study:report -- ../work/trials` from `app` using Node 26. The report checks scores and prints aggregate counts and median times. Each file counts once, so check for repeated participants. See the [field protocol](docs/FIELD-TEST.md). No student outcomes have been measured.

**Classroom report.** Open [PaperNet-Report.html](release/PaperNet-Report.html), switch to English if needed and select unedited CSV files together. The browser and the command-line tool use the same validator. Both recompute correct answers from each choice. The page reports the four paired outcomes, individual question scores, order, median time, hints and reported difficulties. Repeated rows need review. Oral counts are optional human observations. Blank counts stay unmeasured. Use **Print or save PDF** to save an aggregate copy. The page does not upload or store the responses. [Report introduction](docs/classroom-report.png)

![The self-check introduction and choice of question order](docs/self-check.png)

## Try it in 30 seconds

1. Open the downloaded `release/PaperNet-Lab.html` in a desktop browser. No installation, sign-in or camera is needed. The language toggle switches between English and Chinese.
2. Predict who receives PC A’s broadcast. Press **Send broadcast**. Watch the switch check each port. Compare your answer with the actual recipients.
3. Select **Try the challenge**. Make A and B reachable while keeping C separate. Drag or tap a PC to move it. With a keyboard, Tab to a PC and press the arrow keys or Enter.
4. Press **Check network**. You can undo a virtual move, request a hint, reset the puzzle, or send another broadcast while editing.
5. After solving, choose **Review moves**. Play the solution, step through it with the arrow buttons, or use the slider. Step 0 shows the starting layout. Each later step compares the new configuration with the one immediately before it.

Use the four-corners button below the desk for a larger view. The current answer, puzzle and moves are preserved. Use the same button to exit or press Escape. Browsers that block full screen expand the lesson inside the page.

### Check your explanation

A and C begin in VLAN 10. B is in VLAN 20. Only C receives A’s first broadcast. Moving B to VLAN 10 connects A to B, but now C can receive their broadcasts too. Undo that move. Moving A to VLAN 20 separates C while connecting A and B. One move is sufficient. Moving B first and then C also satisfies the goal in two moves.

![The review shows a new A–B link, a newly isolated A–C pair and no change for B–C](docs/move-review.png)

The review uses the scored path, so undone moves and rejected attempts do not appear. The highlighted label marks the port that moved. The review never changes the score. A camera solution is reconstructed from port assignments on a virtual board. No camera images are retained for playback.

| Challenge | What is checked | Shortest solution |
| --- | --- | --- |
| First broadcast | Predict, observe, then meet all three pairwise requirements. Eighteen unsolved combinations from three targets and eight assignments. | One move for every starting puzzle |
| Group five PCs | Make ABC and DE two separate groups. Twenty starting assignments selected from 32 possibilities. | Two moves. Try B and E in the first puzzle. |
| Safe migration | Swap A and B while preserving their isolation on every step. The final VLAN numbers matter here. | Three moves. A to 30, B to 10, A to 20 is one solution. |
| Campus network | Separate staff, students and guest. Try a different sender to inspect each VLAN. | Two, three and three moves for cases 1–3. |

The first two challenges and the campus cases accept equivalent VLAN labels. Safe migration enforces assigned destinations. Only the first exercise supports printed cards. One press of **Undo** removes the last virtual move from the scored path. **Reset** starts the current puzzle over.

| A common mistake | Verified one-move solution |
| --- | --- |
| ![All three computers are connected](docs/three-connected.png) | ![One-move solution](docs/one-move.png) |

## Camera lab · experimental

Print the supplied A4 sheet at actual size and keep the white borders. Alternatively, open [Card display](https://ki123-gif.github.io/PaperNet/#cards) on a second screen, point the camera at its three markers and tap A to move it. Reflections, focus and display flicker can affect recognition. Use a local server on the same device or an HTTPS page. Select **Camera lab** and allow video. The first puzzle expects A and C on the left and B on the right in the camera image. Hold still until all three are detected. Predict first, then move a card during the editing step. Only the three-PC lesson uses camera input. Switching to the camera from an advanced exercise opens the first lesson on successful permission.

Only the language preference uses local storage. Frames are processed in the browser. There is no backend, microphone request, frame upload or recording in the app. Switching back to the virtual desk stops the stream and keeps the current three-PC configuration. Real lighting and print reliability still require a physical trial. See [现场记录表](docs/FIELD-TEST.md).

If the stream stalls for over 450 ms, checking pauses. Put the cards back in the last confirmed groups and wait for three stable samples before moving again. Loss of a single card during normal tracking locks checking until it reappears. If startup hangs for six seconds after permission, PaperNet releases the track. A disconnected camera returns you to the virtual desk. You can cancel a pending request by selecting **Virtual desk**.

If a card vanishes, a dashed outline briefly marks its last stable position. The outline cannot trigger a move. Duplicate IDs, low light and small markers can prompt suggestions. Expand **Camera stats** below the desk to measure page refresh callbacks and detection samples separately. The complete sample count means all three distinct markers were found. It does not measure the accuracy of physical moves. Collapse and reopen to start a new measurement.

## Paper-card field check

The [field check](release/PaperNet-Field.html) is a separate Chinese-language tool for the person running a trial. It uses the same detector and port rules as the lab. Print the cards, start the camera yourself, keep them still for 30 seconds, then follow the prompts for ten crossings and three occlusions. The report contains counts and timing only. Record the real input source and any discrepancies separately using the [field sheet](docs/FIELD-TEST.md).

Use `npm run build:field` in `app` to create `dist/field/field.html`. Run it after the regular build, which clears `dist`. Use `npm run test:field` for the synthetic camera checks. The regular student build stays independent of the field tool.

Two other checks are available before you open the camera. Choose **10 分钟长测** to log per-minute detection counts, missed cards, moves and refresh rate over ten minutes. Choose **相机开关 5 次** for five manually started sessions. Each session requires an aligned layout, ended video tracks and a detached player. A human must still check the physical camera indicator and note any device heating. JSON reports stay on the device unless the operator shares them.

Run `npm run test:field:soak` in `app` for a ten-minute, real-time test of the field page with a synthetic video source. This is separate from the student lab endurance check.

[Camera field notes](https://ki123-gif.github.io/PaperNet/PaperNet-Field.html#evidence) reads up to three JSON exports from one setup. It flags missing or inconsistent measurements and separates manual observations from measured counts. Mark the source of each input and print the summary before closing the tab. The software cannot verify physical provenance.

## Build from source

Use a recent Node.js with native TypeScript support for the test scripts. Tested with Node 26.12.1 and npm 11.20.0 on Windows. Run from the extracted project root. On Windows PowerShell, use `npm.cmd` or `npx.cmd` if script execution is restricted.

```sh
cd app
npm ci
npm run dev
```

Open the localhost URL printed by Vite for the interactive home page. `/PaperNet-Free.html`, `/PaperNet-AR.html`, `/PaperNet-Lab.html`, `/PaperNet-Field.html` and `/PaperNet-Report.html` serve the same lessons and tools during development. Use a second terminal in `app` for the tests and standalone build.

```sh
npm test
npm run test:light
npx playwright install chromium --only-shell
npm run test:e2e
```

For an additional Firefox run, use `npx playwright install firefox` and then `npx playwright test --browser=firefox` after building. The camera tests use synthetic marker streams and never need a physical camera.

Run `npm run test:soak` separately to hold three synthetic cards in view for ten minutes. The test logs cumulative timing and sample counts every minute, then moves A, checks the answer and confirms the track has stopped.

`npm run build` type-checks and bundles the app, then includes notices for the runtime dependencies. The output is `app/dist/index.html`. The browser tests rebuild it before opening it. The lockfile includes npm mirror URLs. Network access is needed to install dependencies on a new computer.

### Prepare the local review package

From `app`, run `npm run review:local`. This rebuilds the interactive home page, free lab, AR page, guided lab, field page and report, checks them against the copies in `release` and prints a fresh folder under `work/reviews`. If any copy differs, inspect it and update the release file after testing. The folder includes the bilingual index, free lab, AR page, guided lab, self-check link, field page, classroom report, A4 PDF, captioned MP4, subtitles and a manifest with file sizes and SHA-256 digests.

Run `npm run review:serve` to preview a fresh package on the same computer at `http://127.0.0.1:4196/`. Use Ctrl+C to stop it. For a static host, use only the contents of the generated PaperNet folder. Keep the private draft, responses and work files out of public hosting.

The earlier [virtual walkthrough](release/PaperNet-Walkthrough.mp4) shows 0.4.0. To reproduce the 0.8.0 walkthrough, use the 0.8.0 source commit, build all four pages and install the Playwright Chromium shell. Run `node tools/rehearse.mjs` then `node tools/render-demo.mjs` from `app` with FFmpeg and libass available. The scripts write local video under `work/showcase-080`, using a scripted pointer, a synthetic stream and the English captions in `release`. The encoder refuses to overwrite a previous MP4. Check the actual opening, caption timing, registration division and evidence before publishing an edit.

## How it works

- **Input.** Pointer, touch, keyboard and camera input become requests to change one port. The three 6×6 markers use a custom dictionary. The detector checks candidate quadrilaterals and samples their cells. A center dead zone and three consecutive samples guard against repeated moves.
- **Rules.** `app/src/engine.ts` evaluates pairs, generates the puzzle sequence with a fixed seed, validates changes and runs breadth-first search. Each legal action costs one. Searching in increasing path length yields a minimum, even if several solutions exist.
- **Feedback.** The simulation takes a frozen snapshot. The switch receives a frame and evaluates the other ports. One ordered list of events drives the visual path, captions and answer. The order is slowed for teaching.
- **Display.** `Home.tsx` and `NetworkDesk.tsx` pair a Three.js scene with SVG cables and keyboard controls. `rig.ts` builds the computer and switch geometry. `models.ts` supplies embedded WebP views for the lab and replays. The home puzzle also works with these images when WebGL is unavailable or reduced motion is requested. After changing the models, use `npm run bake:desk` from `app` with Playwright Chromium installed to refresh `src/hardware` before building. [Mobile screenshot](docs/mobile.png)
- **Scope.** A single layer 2 switch, working links, access ports and no inter-VLAN routing. Moving a real PC does not reconfigure a switch. PaperNet does not run ping, change real equipment, model routing or provide calibrated 3D pose tracking.

The original M0 source and tests remain in [baseline/PaperNet-M0](baseline/PaperNet-M0). [Current status](STATUS.md), [AI assistance](docs/AI-USAGE.md) and [credits](docs/CREDITS.md) describe this build.
