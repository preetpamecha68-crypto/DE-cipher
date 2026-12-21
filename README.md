# DE-CIPHER

A four-stage, browser-based decryption and puzzle experience.

## Run locally
1. Install Node.js 18 or newer.
2. Open this folder in a terminal.
3. Run `npm start`.
4. Visit `http://localhost:3000`.

## Deploy to GitHub + Render
1. Create a new GitHub repository.
2. Upload the contents of this ZIP to the repository root.
3. In Render, choose **New + → Web Service** and connect the repository.
4. Render detects `render.yaml`. If prompted, use:
   - Build command: `npm install`
   - Start command: `npm start`
5. Deploy. No environment variables or paid APIs are required.

## Stages
- Stage 01: Short directional-path challenge (keyboard arrows or on-screen controls).
- Stage 02: Manual cipher selection and decoding.
- Stage 03: Six-piece interlocking jigsaw with drag-and-drop snapping.
- Stage 04: Final code verification.

The demo's final answer is `NOVA-28`. Change `FINAL_CODE` in `public/app.js` to customize it.
