# Audio, TTS, and Subtitle Integration

Use this skill for narration audio, TTS adapters, FFmpeg mixing, music, sound effects, and subtitle timing.

- Inspect current audio scripts, provider adapters, workflow inputs, and subtitle parser before changing anything.
- Preserve existing TTS provider order and fallback behavior unless explicitly requested otherwise.
- Keep animation rendering compatible with externally generated narration; do not introduce paid services as required dependencies.
- Validate audio existence, nonzero size, duration, codec, sample rate, peak level, and final muxed audio stream.
- Verify music ducking, SFX cue timing, and fade behavior when those features are touched.
- Support the subtitle formats already accepted by the parser; avoid breaking array/segments/words variants.
- Distinguish estimated word timing from forced alignment and disclose limitations.
- Never silently substitute silence for failed narration.
