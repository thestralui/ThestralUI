import { VideoPlayerFixture } from '../families/VideoPlayerFixture'
import { DemoFrame } from '../families/DemoFrame'

export function VideoPlayerCase() {
  return (
    <DemoFrame maxWidth={384}>
      <VideoPlayerFixture />
    </DemoFrame>
  )
}
