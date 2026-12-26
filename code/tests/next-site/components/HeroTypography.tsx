import { AnimatePresence } from '@thestralui/animate-presence'
import { memo, useEffect, useRef, useState } from 'react'
import type { Heading, TextProps } from 'thestralui'
import {
  Button,
  Card,
  H1,
  H2,
  Paragraph,
  XStack,
  YStack,
  useDidFinishSSR,
} from 'thestralui'

const families = ['silkscreen', 'mono', 'heading'] as const
type Family = (typeof families)[number]

export const HeroTypography = memo(() => {
  const [family, setFamily] = useState<Family>(families[0])
  const ref = useRef<React.ComponentRef<typeof YStack>>(null)
  const isIntersecting = false

  useEffect(() => {
    if (!isIntersecting) {
      return
    }
    const next = () => {
      setFamily((cur) => {
        return families[(families.indexOf(cur) + 1) % families.length]
      })
    }
    const tm = setInterval(next, 4200)
    next()
    return () => {
      clearInterval(tm)
    }
  }, [isIntersecting])

  return (
    <>
      <YStack position="absolute" inset={0} className="" opacity={0.1} />
      {/* -5 my to fir grid nicely */}
      <YStack my={-5} position="relative" gap="8">
        <YStack ref={ref} gap="3">
          <H2>
            Beautifully expressive font systems with{' '}
            <span className="clip-text rainbow">rhythm</span>.
          </H2>
        </YStack>

        <XStack position="relative" gap="8" flexDirection="row-reverse sm:column-reverse">
          <OverlayCard />

          <YStack
            h={300}
            w="40%"
            gap="0-5"
            scale="1.1 sm:0.9"
            x="-20px sm:0"
            y="5px sm:0"
          >
            <YStack h={270}>
              <AnimatePresence mode="wait">
                <AnimatedHeading
                  debug
                  key={`${family}1`}
                  index={0}
                  Component={H1}
                  family={family}
                >
                  Swappable
                </AnimatedHeading>
                {/* <AnimatedHeading
                  key={`${family}2`}
                  index={1}
                  Component={H2}
                  family={family}
                  color="blue-10"
                >
                  typed, compiled
                </AnimatedHeading>
                <AnimatedHeading
                  key={`${family}3`}
                  index={2}
                  Component={H3}
                  family={family}
                  color="blue-10"
                >
                  custom per-size
                </AnimatedHeading>
                <AnimatedHeading
                  key={`${family}4`}
                  index={3}
                  Component={H4}
                  family={family}
                  color="green-10"
                >
                  premade or custom
                </AnimatedHeading>
                <AnimatedHeading
                  key={`${family}5`}
                  index={4}
                  Component={H5}
                  family={family}
                  color="yellow-10"
                >
                  easy to author
                </AnimatedHeading>
                <AnimatedHeading
                  key={`${family}6`}
                  index={5}
                  Component={H6}
                  family={family}
                  color="red-10"
                >
                  font themes
                </AnimatedHeading> */}
              </AnimatePresence>
            </YStack>
          </YStack>
        </XStack>
      </YStack>
    </>
  )
})

const OverlayCard = () => {
  return (
    <Card borderWidth={1} shadowColor="shadow-color" shadowRadius={60}>
      <YStack p="6 sm:5" gap="5">
        <Paragraph text="left" size="8" fontWeight="400" letterSpacing={-1}>
          Use, swap and share fonts with typed vertical rhythm.
        </Paragraph>

        <Paragraph text="left" size="6" color="color-8" fontWeight="400">
          Typed, sizable fonts with control over every facet - weight, spacing,
          line-height, letter-spacing, color and more.
        </Paragraph>

        <Button aria-label="Fonts docs">
          <Button.Text style={{ fontFamily: 'silkscreen' }}>Fonts &raquo;</Button.Text>
        </Button>
      </YStack>
    </Card>
  )
}

const AnimatedHeading = memo(
  ({
    disableAnimation,
    Component,
    children,
    family,
    index,
    ...rest
  }: {
    disableAnimation?: boolean
    family: Family
    Component: typeof Heading
    children: React.ReactNode
    index: number
  } & TextProps) => {
    return (
      <Delay passThrough={disableAnimation} by={index * 180 + 20}>
        <Component
          transition={disableAnimation ? null : 'lazy'}
          opacity="1 enter:0 exit:0"
          y="0 enter:-10px exit:10px"
          pr="1 sm:0"
          my="1"
          // Only heading is a configured token. The other names are CSS families.
          fontFamily={family === 'heading' ? family : undefined}
          style={{
            color: 'red-10',
            fontFamily: family === 'heading' ? undefined : family,
          }}
          textShadowColor="shadow-2"
          textShadowRadius={3}
          textShadowOffset={{ width: 0, height: 3 }}
          ellipsis
          {...rest}
        >
          {children}
        </Component>
      </Delay>
    )
  }
)

const Delay = ({
  children,
  by,
  passThrough,
}: {
  children: React.ReactNode
  by: number
  passThrough?: boolean
}) => {
  const isMounted = useDidFinishSSR()
  const [done, setDone] = useState(false)

  useEffect(() => {
    const showTimer = setTimeout(() => setDone(true), by)
    return () => clearTimeout(showTimer)
  })

  if (passThrough) {
    return children
  }

  return !isMounted || !done ? null : children
}
