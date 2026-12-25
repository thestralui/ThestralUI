import type { ReactNode } from 'react'
import { Text, View, XStack, YStack, isWeb, styled, type GetProps } from 'thestralui'

type Sample = readonly [string, GetProps<typeof View>]
function Swatches({
  entries,
  side = 60,
  gap = 8,
  padding = 0,
}: {
  entries: readonly Sample[]
  side?: number
  gap?: number
  padding?: number
}) {
  return (
    <XStack gap={gap} padding={padding}>
      {entries.map(([name, props]) => (
        <View key={name} id={`sv-${name}`} width={side} height={side} {...props} />
      ))}
    </XStack>
  )
}

const Badge = styled(View, {
  backgroundColor: 'rgb(255,255,255)',
  width: 120,
  height: 80,
  padding: 12,
  borderRadius: 12,
  boxShadow: '0 1px 3px rgba(0,0,0,0.12)',
  variants: {
    variant: {
      danger: { backgroundColor: 'rgb(239,68,68)' },
      primary: { backgroundColor: 'rgb(99,102,241)' },
    },
  } as const,
})
function Group({ title, children }: { title: string; children: ReactNode }) {
  return (
    <YStack gap={8}>
      <Text color="color-8" fontSize={14} fontWeight="600">
        {title}
      </Text>
      <XStack gap={12} flexWrap="wrap" alignItems="flex-start">
        {children}
      </XStack>
    </YStack>
  )
}

export function StyleValidation() {
  return (
    <YStack id="sv-root" gap={24} padding={20} bg="background">
      <Text color="color" fontSize={20} fontWeight="bold">
        Style Validation
      </Text>
      <Group title="Layout">
        <View
          id="sv-layout-relative"
          bg="rgb(200,200,200)"
          position="relative"
          width={100}
          height={100}
        >
          <View
            id="sv-layout-absolute"
            bg="rgb(100,100,255)"
            position="absolute"
            zIndex={10}
            top={5}
            bottom={5}
            left={5}
            right={5}
          />
        </View>
        <View
          id="sv-overflow"
          width={60}
          height={60}
          bg="rgb(200,200,200)"
          overflow="hidden"
        >
          <View bg="rgb(255,100,100)" width={120} height={120} />
        </View>
      </Group>
      <Group title="Flexbox">
        <XStack
          id="sv-flex-row"
          width={200}
          bg="rgb(240,240,240)"
          gap={8}
          padding={8}
          alignItems="center"
          justifyContent="space-between"
        >
          {(['rgb(255,0,0)', 'rgb(0,255,0)', 'rgb(0,0,255)'] as const).map((fill, i) => (
            <View
              key={fill}
              id={`sv-flex-child-${i + 1}`}
              bg={fill}
              width={30}
              height={30}
              flexGrow={i === 1 ? 1 : undefined}
            />
          ))}
        </XStack>
        <YStack
          id="sv-flex-col"
          width={80}
          gap={4}
          padding={4}
          bg="rgb(240,240,240)"
          alignItems="stretch"
        >
          <View id="sv-flex-col-child" bg="rgb(100,200,100)" height={20} />
          <View bg="rgb(100,100,200)" height={20} />
        </YStack>
      </Group>
      <Group title="Spacing">
        <View id="sv-spacing-outer" bg="rgb(200,200,255)">
          <View
            id="sv-spacing"
            width={100}
            height={60}
            bg="rgb(255,255,255)"
            margin={12}
            padding={16}
            paddingHorizontal={24}
          />
        </View>
      </Group>
      <Group title="Sizing">
        <View id="sv-sizing-container" width={200} height={100}>
          <View
            id="sv-sizing"
            bg="rgb(100,200,255)"
            height="100%"
            width="50%"
            minWidth={60}
            maxWidth={150}
          />
        </View>
      </Group>
      <Group title="Typography">
        <YStack gap={4}>
          <Text
            id="sv-text-basic"
            color={isWeb ? 'rgb(17,24,39) dark:gray-100' : 'rgb(17,24,39)'}
            lineHeight="24px"
            letterSpacing={1.5}
            fontWeight="700"
            fontSize={18}
          >
            Bold 18px
          </Text>
          <Text
            id="sv-text-transform"
            fontSize={14}
            color={isWeb ? 'rgb(100,100,100) dark:gray-300' : 'rgb(100,100,100)'}
            textAlign="center"
            textDecorationLine="underline"
            textTransform="uppercase"
          >
            uppercase underline
          </Text>
        </YStack>
      </Group>
      <Group title="Backgrounds">
        <Swatches
          entries={[
            ['bg-color', { backgroundColor: 'rgb(99,102,241)' }],
            [
              'bg-gradient',
              {
                backgroundImage:
                  'linear-gradient(135deg, rgb(99,102,241), rgb(236,72,153))',
              },
            ],
          ]}
        />
      </Group>
      <Group title="Borders">
        <Swatches
          entries={[
            [
              'border-basic',
              {
                borderRadius: 8,
                borderWidth: 2,
                borderStyle: 'solid',
                borderColor: 'rgb(220,38,38)',
              },
            ],
            [
              'border-mixed',
              {
                borderTopLeftRadius: 12,
                borderTopRightRadius: 12,
                borderLeftWidth: 0,
                borderRightWidth: 0,
                borderBottomWidth: 1,
                borderTopWidth: 4,
                borderTopColor: 'rgb(0,0,255)',
                borderBottomColor: 'rgb(200,200,200)',
              },
            ],
            [
              'outline',
              {
                outlineColor: 'rgb(34,197,94)',
                outlineStyle: 'solid',
                outlineWidth: 2,
                outlineOffset: 4,
              },
            ],
          ]}
        />
      </Group>
      <Group title="Effects">
        <Swatches
          entries={[
            ['opacity', { opacity: 0.5, bg: 'rgb(0,0,0)' }],
            [
              'shadow',
              { boxShadow: '0 4px 12px rgba(0,0,0,0.25)', bg: 'rgb(255,255,255)' },
            ],
            [
              'cursor',
              {
                cursor: 'pointer',
                userSelect: 'none',
                pointerEvents: 'auto',
                bg: 'rgb(200,200,200)',
              },
            ],
          ]}
        />
      </Group>
      <Group title="Transforms">
        <Swatches
          side={40}
          gap={24}
          padding={20}
          entries={[
            ['rotate', { rotate: '45deg', bg: 'rgb(168,85,247)' }],
            ['scale', { scale: 0.75, bg: 'rgb(234,179,8)' }],
            ['translate', { x: 10, y: -5, bg: 'rgb(14,165,233)' }],
          ]}
        />
      </Group>
      <Group title="Hover / Press / Focus">
        <Swatches
          side={80}
          gap={12}
          entries={[
            [
              'hover',
              {
                backgroundColor: 'rgb(34,197,94) hover:rgb(22,163,74)',
                scale: 'hover:1.05',
              },
            ],
            [
              'press',
              {
                backgroundColor: 'rgb(59,130,246) press:rgb(29,78,216)',
                opacity: 'press:0.8',
              },
            ],
            [
              'focus',
              {
                backgroundColor: 'rgb(200,200,200)',
                borderWidth: 'focus:2px',
                borderColor: 'focus:rgb(99,102,241)',
                outlineWidth: 'focus-visible:2px',
                outlineStyle: 'focus-visible:solid',
                outlineColor: 'focus-visible:rgb(99,102,241)',
                tabIndex: 0,
              },
            ],
          ]}
        />
      </Group>
      <Group title="Media Queries">
        <View
          id="sv-media"
          width={80}
          height={80}
          bg="rgb(255,0,0) max-lg:rgb(0,0,255) max-md:rgb(0,255,0)"
        />
      </Group>
      <Group title="Styled Variants">
        <XStack gap={8}>
          {([undefined, 'primary', 'danger'] as const).map((variant) => (
            <Badge
              key={variant ?? 'default'}
              id={`sv-styled-${variant ?? 'default'}`}
              {...(variant ? { variant } : {})}
            />
          ))}
        </XStack>
      </Group>
    </YStack>
  )
}
