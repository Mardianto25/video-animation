# Claude Code Project Guide

## Project identity
This repository contains a CPU-friendly 2D flat-vector storytelling animation engine built with Remotion, React, TypeScript/TSX, SVG, Node.js, and FFmpeg. The target format is vertical 9:16, 1080x1920, 30 FPS. The engine supports character rigs, actions, expressions, environments, props, camera movement, transitions, narration input, subtitles, music/SFX, and GitHub Actions rendering.

## Mandatory workflow
1. Inspect the repository before changing anything: README, QA_REPORT, package.json, tsconfig, Remotion entry/root, src/animation, scripts, stories, public assets, and all workflows.
2. Read the relevant skill in .claude/skills before implementing a task.
3. Preserve existing architecture and working behavior. Do not replace the animation engine or rewrite large files without a clear need.
4. Treat checked-in code and workflows as source of truth. README/QA_REPORT may describe limitations; verify current code before relying on them.
5. Prefer small, isolated, typed, deterministic changes. Keep rendering CPU-compatible and avoid GPU/CUDA or paid generation APIs as hard dependencies.
6. Never hardcode credentials, tokens, cookies, or private URLs. Use environment variables and GitHub Secrets.
7. Do not regenerate or overwrite narration, subtitles, story assets, or rendered videos unnecessarily. Preserve resumability and idempotency.
8. Do not commit node_modules, caches, secrets, or large generated media unless explicitly requested.

## Animation and story rules
- Maintain character identity using canonical definitions/assets; avoid ad-hoc redesigns between scenes.
- Keep motion deterministic and frame-driven. Avoid time/random/browser-dependent animation behavior.
- Respect 9:16 safe areas, subtitle readability, face clearance, scene timing, and consistent art direction.
- Validate story JSON and all referenced character/action/expression/location/prop identifiers.
- Match scene duration to narration/audio duration; distinguish estimated subtitle timing from true word-level alignment.
- Avoid silently producing empty audio or a video with missing streams.

## Audio and TTS
- Inspect the repository's current TTS and audio integration before changing provider order or adapters.
- Preserve existing provider priority and fallback behavior unless explicitly asked to change it.
- Keep TTS optional to the animation engine: accept existing narration audio and subtitle files through documented inputs.
- Check audio duration, codec, sample rate, peak/clipping, and subtitle synchronization.

## Verification
Before reporting completion:
- Run available story validation and relevant tests/typechecks.
- Inspect workflow YAML, paths, inputs, permissions, cache keys, and artifact paths.
- If possible, run the actual Remotion render and inspect frames from the output video.
- Use ffprobe to verify codec, dimensions, FPS, duration, and audio stream.
- Clearly separate checks actually run from checks not possible in the current environment.
- Never claim GitHub Actions or Remotion rendering passed without execution evidence.

## Git discipline
- Work on a feature branch; do not push directly to main.
- Summarize changed files, tests, render status, and remaining risks.
- Open a PR for review. Never merge unless the user explicitly asks.
