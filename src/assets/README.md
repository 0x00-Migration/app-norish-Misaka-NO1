# Timer sound

`timer-done.wav` is derived from Norish v0.27.0-beta, commit `0f147fe5cff3b49b763a602da36fcc0d935387e0`, `apps/web/public/sounds/timer-done.mp3`. The original project license and attribution are retained in the repository LICENSE and THIRD_PARTY_NOTICES.md.

Conversion uses the pinned build prepared by `scripts/prepare-media.mjs`:

```sh
ffmpeg -nostdin -i timer-done.mp3 -ac 1 -ar 22050 -c:a pcm_s16le timer-done.wav
```

PCM WAV avoids the target runtime's unsupported MP3 audio decoder while preserving the original timer notification sound.
