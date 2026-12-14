# Remotion Animation Engine

Use this skill for compositions, Remotion components, scene timing, transitions, frame-driven motion, rendering, and performance.

- Inspect current Remotion version, entry point, Root registration, package scripts, and workflow before edits.
- Preserve the existing composition IDs and metadata behavior unless the task requires a deliberate migration.
- Use useCurrentFrame/interpolate/spring and deterministic calculations; do not use wall-clock time or random values in render paths.
- Keep SVG generation deterministic and minimize per-frame allocations/DOM complexity.
- Respect 1080x1920, 9:16, 30 FPS defaults while honoring story-level overrides.
- Check durationInFrames against parsed story duration and FPS.
- Keep CPU concurrency configurable and conservative for GitHub-hosted runners.
- Validate with existing scripts, render a short sample where possible, and inspect beginning/middle/end frames.
- Report actual Remotion render status separately from preview/Chromium rasterization.
