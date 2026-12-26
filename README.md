# PaperNet · VLAN Lab · 0.6.0

**Predict a broadcast, change the network, and explain what changed.** PaperNet is a small learning tool for students who have access to a browser but may not have a managed switch. Drag a virtual PC or move a printed marker on a desk. A card’s position selects the VLAN assigned to a simulated access port.

[Download the offline lab](https://github.com/ki123-gif/PaperNet/raw/refs/heads/main/release/PaperNet-Lab.html) · [Printable cards](release/PaperNet-Cards.pdf) · [Watch the 150-second demo](release/PaperNet-Showcase.mp4) · [English captions](release/PaperNet-Showcase.en.srt) · [Test report](docs/TEST-REPORT.md) · [中文说明](STATUS.md)

**Quick start.** Download the project, keep the files in `release` together and open [index.html](release/index.html). The bilingual start page links to the lab, campus challenge, camera instructions and self-check. The English walkthrough has on-screen captions and no audio. A labeled synthetic camera stream demonstrates how the detector responds to missing markers. Physical tests and student results are pending.

![PaperNet start page with three paper markers and a switch](docs/home.png)

## Campus network

Open **Campus challenge**. A guest sees broadcasts from a grade server. Change the sender to inspect another device or press **Broadcast** to watch each switch decision. In the first case, move server B to VLAN 10 and student D to VLAN 20. The teacher alone now receives B’s broadcast. Try the next two incidents with the same three goals.

A and B form the staff group, C and D form the student group, and E is the only guest. The engine checks every pair. Swapping the VLAN labels preserves the grouping. The model covers broadcasts on a single layer 2 switch. Real access to a server depends on additional policies and controls.

![Campus challenge and sender picker](docs/campus.png)

[Campus challenge at phone width](docs/campus-mobile.png)

## Optional self-check

To start without seeing the lab's rule or an example, open [PaperNet-Self-Check.html](release/PaperNet-Self-Check.html) with `PaperNet-Lab.html` in the same folder. With a local server, link directly to `PaperNet-Lab.html#self-check` in the review package. For a trial, use this direct entry before showing the illustrated home page or the demo. From the ordinary lab, select **Self-check** (the clipboard on narrow screens). Entering stops any camera stream. Leaving restores the previous virtual puzzle.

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

Print the supplied A4 sheet at actual size and keep the white borders. Use a local server on the same device or an HTTPS page. Select **Camera lab** and allow video. The first puzzle expects A and C on the left and B on the right in the camera image. Hold still until all three are detected. Predict first, then move a card during the editing step. Only the three-PC lesson uses camera input. Switching to the camera from an advanced exercise opens the first lesson on successful permission.

Only the language preference uses local storage. Frames are processed in the browser. There is no backend, microphone request, frame upload or recording in the app. Switching back to the virtual desk stops the stream and keeps the current three-PC configuration. Real lighting and print reliability still require a physical trial. See [现场记录表](docs/FIELD-TEST.md).

If the stream stalls for over 450 ms, checking pauses. Put the cards back in the last confirmed groups and wait for three stable samples before moving again. Loss of a single card during normal tracking locks checking until it reappears. If startup hangs for six seconds after permission, PaperNet releases the track. A disconnected camera returns you to the virtual desk. You can cancel a pending request by selecting **Virtual desk**.

If a card vanishes, a dashed outline briefly marks its last stable position. The outline cannot trigger a move. Duplicate IDs, low light and small markers can prompt suggestions. Expand **Camera stats** below the desk to measure page refresh callbacks and detection samples separately. The complete sample count means all three distinct markers were found. It does not measure the accuracy of physical moves. Collapse and reopen to start a new measurement.

## Paper-card field check

The [field check](release/PaperNet-Field.html) is a separate Chinese-language tool for the person running a trial. It uses the same detector and port rules as the lab. Print the cards, start the camera yourself, keep them still for 30 seconds, then follow the prompts for ten crossings and three occlusions. The report contains counts and timing only. Record the real input source and any discrepancies separately using the [field sheet](docs/FIELD-TEST.md).

Use `npm run build:field` in `app` to create `dist/field/field.html`. Run it after the regular build, which clears `dist`. Use `npm run test:field` for the synthetic camera checks. The regular student build stays independent of the field tool.

Two other checks are available before you open the camera. Choose **10 分钟长测** to log per-minute detection counts, missed cards, moves and refresh rate over ten minutes. Choose **相机开关 5 次** for five manually started sessions. Each session requires an aligned layout, ended video tracks and a detached player. A human must still check the physical camera indicator and note any device heating. JSON reports stay on the device unless the operator shares them.

Run `npm run test:field:soak` in `app` for a ten-minute, real-time test of the field page with a synthetic video source. This is separate from the student lab endurance check.

## Build from source

Use a recent Node.js with native TypeScript support for the test scripts. Tested with Node 26.12.1 and npm 11.20.0 on Windows. Run from the extracted project root. On Windows PowerShell, use `npm.cmd` or `npx.cmd` if script execution is restricted.

```sh
cd app
npm ci
npm run dev
```

Open the localhost URL shown by Vite. For tests and a self-contained build, use a second terminal in `app`.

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

From `app`, run `npm run review:local`. This rebuilds the lab, field page and report, checks them against the copies in `release` and prints a fresh folder under `work/reviews`. If any copy differs, inspect it and update the release file after testing. The folder includes the bilingual index, lab, self-check link, field page, classroom report, A4 PDF, captioned MP4, subtitles and a manifest with file sizes and SHA-256 digests.

Run `npm run review:serve` to preview a fresh package on the same computer at `http://127.0.0.1:4196/`. Use Ctrl+C to stop it. For a static host, use only the contents of the generated PaperNet folder. Keep the private draft, responses and work files out of public hosting.

The earlier [virtual walkthrough](release/PaperNet-Walkthrough.mp4) shows 0.4.0. The 0.6.0 recording uses `node tools/rehearse.mjs` from `app` with the lab and report built and the Playwright Chromium shell installed. It writes raw browser video to `work/rehearsal` with an automated pointer and the test marker stream. Check the actual opening, caption timing, registration division and evidence before publishing an edit.

## How it works

- **Input.** Pointer, touch, keyboard and camera input become requests to change one port. The three 6×6 markers use a custom dictionary. The detector checks candidate quadrilaterals and samples their cells. A center dead zone and three consecutive samples guard against repeated moves.
- **Rules.** `app/src/engine.ts` evaluates pairs, generates the puzzle sequence with a fixed seed, validates changes and runs breadth-first search. Each legal action costs one. Searching in increasing path length yields a minimum, even if several solutions exist.
- **Feedback.** The simulation takes a frozen snapshot. The switch receives a frame and evaluates the other ports. One ordered list of events drives the visual path, captions and answer. The order is slowed for teaching.
- **Display.** `main.tsx` controls the bilingual interface. `board.tsx` renders the desk and SVG wires. `models.ts` renders reusable images once from original Three.js geometry. CSS icons are available without WebGL. [Mobile screenshot](docs/mobile.png)
- **Scope.** A single layer 2 switch, working links, access ports and no inter-VLAN routing. Moving a real PC does not reconfigure a switch. PaperNet does not run ping, change real equipment, model routing or provide calibrated 3D pose tracking.

The original M0 source and tests remain in [baseline/PaperNet-M0](baseline/PaperNet-M0). [Current status](STATUS.md), [AI assistance](docs/AI-USAGE.md) and [credits](docs/CREDITS.md) describe this build.
