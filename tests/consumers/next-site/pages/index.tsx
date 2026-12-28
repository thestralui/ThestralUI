import { Menu, X } from '@thestralui/local-icons'
import Link from 'next/link'
import { Button, H1, Popover, YStack } from 'thestralui'
import { HeroTypography } from '../components/HeroTypography'

export default function Home() {
  return (
    <main>
      <header>
        <H1>Write less</H1>
        <Popover>
          <Popover.Trigger asChild>
            <Button aria-label="Open the main menu" icon={Menu} />
          </Popover.Trigger>
          <Popover.Content aria-label="Home menu contents">
            <Link href="/test">Animated heading</Link>
            <Popover.Close asChild>
              <Button aria-label="Close the main menu" icon={X} />
            </Popover.Close>
          </Popover.Content>
        </Popover>
      </header>
      <YStack position="relative">
        <HeroTypography />
      </YStack>
    </main>
  )
}
