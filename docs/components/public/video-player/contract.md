---
{
  "family": "video-player",
  "status": "draft",
  "since": "4.1.0",
  "owner": "thestral-ui",
  "platforms": ["native", "web"],
  "rendering": "client-only"
}
---

# VideoPlayer component contract

## Purpose

Play one video inline with a poster, playback controls and a transcript or visual description. The system look supports fullscreen on phones. See the [reference and live example](../../../reference/components/video-player/1.0.0.mdx).

## Slots

| Slot | Requirement | Omission |
| --- | --- | --- |
| `engine` | Optional | Browsers use HTML video. Phones report an unavailable player without an engine. |
| `transcript` | Optional | The transcript action is absent. Provide an accessible equivalent alongside the clip. |

## States

| State | Scenario |
| --- | --- |
| respects owner refusal and latches interruptions | [Controlled playback](../../../../tests/components/VideoPlayer.web.test.tsx) |
| clamps pending seeks and reports one end per play | [Seeking and completion](../../../../tests/components/VideoPlayer.web.test.tsx) |
| switches between HTML and drawn controls and rejects autoplay | [Browser playback](../../../../tests/web/VideoPlayer.test.tsx) |
| plays, pauses and opens the transcript in both looks | [Phone playback](../../../../tests/e2e/native/VideoPlayer.test.ts) |

## Tokens

The active theme supplies the button, slider, time and transcript styles. The system player controls follow platform preferences.

## API

[Packed declaration table](props.generated.md)

## Evidence

- [Live example](../../../../apps/docs-site/examples/video-player.tsx)
- [Fixture](../../../../apps/harness/src/families/VideoPlayerFixture.tsx)
- [Harness case](../../../../apps/harness/src/usecases/VideoPlayerCase.tsx)
- [Playback and seeking](../../../../tests/components/VideoPlayer.web.test.tsx)
- [Browser player controls](../../../../tests/web/VideoPlayer.test.tsx)
- [Phone playback and transcript](../../../../tests/e2e/native/VideoPlayer.test.ts)
