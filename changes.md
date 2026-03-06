# Project Changes Log

## Initial Architecture and MVP Setup - 2026-03-05

**Summary:** 
Set up the core architecture for the Sticky Sound Monitor using Electron, React, Vite, and Tailwind CSS. Implemented the MVP features including the Web Audio API for decibel calculation, a transparent and always-on-top window, and IPC-based logging for threshold breaches.

**Details:**
- **Framework & Tooling:** Bypassed standard CLI interactives to manually scaffold an `electron-vite` project with React and TypeScript.
- **Main Process (Electron):** Configured the main `BrowserWindow` with `transparent: true`, `frame: false`, and `alwaysOnTop: true`. Set up a Node `fs` based append-logger to `app.getPath('userData')/threshold_breaches.log` that listens to IPC events.
- **Renderer Process (React):** 
  - Created a custom hook `useAudioMonitor` that requests microphone access (`navigator.mediaDevices.getUserMedia`) and uses `AudioContext` with an `AnalyserNode` to sample time-domain data on every animation frame, calculating RMS and mapping to dB.
  - Implemented the UI in `App.tsx` utilizing Tailwind CSS for glassmorphic design (`backdrop-blur-md`, gradients) and `framer-motion` for fluid animations on the decibel number and the audio frequency visualizer bars.
  - Created a dynamic titlebar with `-webkit-app-region: drag` so the widget can be moved around the desktop freely.
  - Added a basic settings view to configure the dB threshold that triggers the red visual alert and the file logging.
- **Design:** Adhered to the user rules requiring a modern, beautiful aesthetic. Used a slate background with glassmorphism, animated emerald gradients for safe levels, and red/rose gradients for threshold breaches.