# J.A.R.V.I.S HUD Demo

This is a single-page React application that replicates the Iron Man J.A.R.V.I.S HUD interface.

## Features

- **Real-time Webcam Background**: Cyberpunk styled video feed.
- **Hand Tracking**: Uses MediaPipe to track hands in real-time.
- **3D Holographic Earth**: Interactive 3D earth model built with Three.js.
- **Gestures**:
  - **Left Hand**: Rotate the earth (Move palm) and Zoom (Pinch).
  - **Right Hand**: Drag the "Geo-Intel" panel (Pinch and move).
- **Visuals**: glowing cyan UI, scanlines, data streams.

## Setup

1.  Navigate to the project directory:
    ```bash
    cd jarvis-hud
    ```
2.  Install dependencies (already done if you followed the creation steps):
    ```bash
    npm install
    ```
3.  Start the development server:
    ```bash
    npm run dev
    ```

## Usage

- Allow camera access when prompted.
- Stand back so the camera sees your hands.
- Raise your **Left Hand** to control the Earth hologram.
- Raise your **Right Hand** and **Pinch** (touch thumb and index finger) to grab and move the floating panel on the right.

## Tech Stack

- React + Vite
- Tailwind CSS
- Three.js / @react-three/fiber
- MediaPipe Tasks Vision
