# Render Quality Control

Use this skill before declaring a video or workflow production-ready.

## Technical checks
- Story JSON validation and referenced asset existence.
- TypeScript/TSX compilation or project typecheck.
- Remotion composition discovery and metadata/duration.
- MP4 container, H.264 video, AAC audio when expected, 1080x1920, FPS, duration.
- FFmpeg exit status and non-empty output.
- Workflow YAML syntax, Node version, dependency installation, permissions, artifact paths, and timeout.

## Visual/audio checks
- Inspect frames near the start, scene transitions, middle, and ending.
- Check character continuity, clipping, foot grounding, overlapping props, camera framing, subtitle readability, and text timing.
- Listen to narration and inspect audio at the beginning, middle, and end.
- Look for black frames, frozen frames, missing assets, abrupt audio cuts, clipping, and unintended silence.

## Honest reporting
- List commands actually executed and their outcomes.
- Separate automated checks from visual/manual review.
- Explicitly state if Remotion render or GitHub Actions was not run.
- Never treat a Chromium preview as proof that the Remotion composition compiles or renders.
