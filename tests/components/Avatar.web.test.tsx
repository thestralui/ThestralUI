import '@testing-library/jest-dom'

import { Avatar } from '@thestralui/avatar'
import { getDefaultThestralUIConfig } from '@thestralui/config-default'
import { ThestralUIProvider, createThestralUI } from '@thestralui/core'
import { fireEvent, render, waitFor } from '@testing-library/react'
import { useLayoutEffect, useRef } from 'react'
import { describe, expect, it } from 'vitest'

const conf = createThestralUI(getDefaultThestralUIConfig())

function AvatarTest(props: React.ComponentProps<typeof Avatar>) {
  return (
    <ThestralUIProvider config={conf} defaultTheme="light">
      <Avatar circular {...props}>
        <Avatar.Image src="https://example.com/a.png" aria-label="user avatar" />
      </Avatar>
    </ThestralUIProvider>
  )
}

// regression: Avatar.Image used to size itself via getShapeSize(context.size),
// which resolves a NUMERIC size as a size-token index. in the default config
// tokens.size[16] === 224, so <Avatar size={16}> blew the image up to 224px
// inside its 16px frame and object-fit:cover showed a blurry mis-cropped
// corner. the image must instead fill its frame (100%/100%) for any size.
describe('Avatar.Image sizing', () => {
  it('fills the frame for a numeric size (not the size-token value)', () => {
    const { container } = render(<AvatarTest size={16} />)
    const img = container.querySelector('img')
    expect(img).toBeTruthy()
    expect(img).toHaveStyle({ width: '100%', height: '100%' })
  })

  it('fills the frame for a token size', () => {
    const { container } = render(<AvatarTest size="4" />)
    const img = container.querySelector('img')
    expect(img).toBeTruthy()
    expect(img).toHaveStyle({ width: '100%', height: '100%' })
  })
})

it('exposes alt text and treats an unlabelled avatar as decorative', () => {
  const { container, getByRole } = render(
    <ThestralUIProvider config={conf} defaultTheme="light">
      <Avatar>
        <Avatar.Image src="/guest.png" />
      </Avatar>
      <Avatar>
        <Avatar.Image src="/sam.png" alt="Sam" />
      </Avatar>
      <Avatar>
        <Avatar.Image src="/lee.png" aria-label="Lee" />
      </Avatar>
    </ThestralUIProvider>
  )
  expect(container.querySelector('img')).toHaveAttribute('alt', '')
  expect(getByRole('img', { name: 'Sam' })).toHaveAttribute('alt', 'Sam')
  expect(getByRole('img', { name: 'Lee' })).toHaveAttribute('alt', 'Lee')
})

it('hides the fallback when a cached image loads before passive effects', async () => {
  function CachedAvatar({ src }: { src: string }) {
    const root = useRef<HTMLDivElement>(null)
    useLayoutEffect(() => {
      fireEvent.load(root.current!.querySelector('img')!)
    }, [src])

    return (
      <ThestralUIProvider config={conf} defaultTheme="light">
        <div ref={root}>
          <Avatar>
            <Avatar.Image src={src} />
            <Avatar.Fallback testID="fallback" />
          </Avatar>
        </div>
      </ThestralUIProvider>
    )
  }

  const view = render(<CachedAvatar src="/first.svg" />)
  await waitFor(() => expect(view.queryByTestId('fallback')).toBeNull())
  view.rerender(<CachedAvatar src="/second.svg" />)
  await waitFor(() => expect(view.queryByTestId('fallback')).toBeNull())
  fireEvent.error(view.container.querySelector('img')!)
  expect(await view.findByTestId('fallback')).toBeVisible()
})
