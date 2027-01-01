---
{
  "family": "audio-player",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# AudioPlayer component contract

## Purpose

Play a single audio source with play, pause, mute, seek and replay actions and an optional transcript. See the [reference and live example](../../../reference/components/audio-player/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| `engine` | Optional | Browsers use HTML audio. Phones report an unavailable player without an engine. |
| `transcript` | Optional | The transcript action is absent. Provide an accessible equivalent alongside the recording. |

## States

| State | Scenario |
| --- | --- |
| respects owner refusal and latches interruptions | [Controlled playback](../../../../tests/components/AudioPlayer.web.test.tsx) |
| clamps pending seeks and reports one end per play | [Seeking and completion](../../../../tests/components/AudioPlayer.web.test.tsx) |
| switches between HTML and drawn controls and rejects autoplay | [Browser playback](../../../../tests/web/AudioPlayer.test.tsx) |
| plays, pauses and opens the transcript in both looks | [Phone playback](../../../../tests/e2e/native/AudioPlayer.test.ts) |

## Tokens

The active theme supplies the button, slider, time and transcript styles. The system player controls follow platform preferences.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/audio-player.tsx)
- [Fixture](../../../../apps/harness/src/families/AudioPlayerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/AudioPlayerCase.tsx)
- [Playback and seeking](../../../../tests/components/AudioPlayer.web.test.tsx)
- [Browser player controls](../../../../tests/web/AudioPlayer.test.tsx)
- [Phone playback and transcript](../../../../tests/e2e/native/AudioPlayer.test.ts)
