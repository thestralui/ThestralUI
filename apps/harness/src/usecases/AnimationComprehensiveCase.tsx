import { AnimatePresence } from '@thestralui/animate-presence'
import { useEffect, useRef, useState, type ReactElement } from 'react'
import { H2, Paragraph, Square, Text, View, XStack, YStack } from 'thestralui'
import { Button } from '../components/Button'

type Probe = {
  id: string
  label: string
  presence?: boolean
  initiallyHidden?: boolean
  phases?: readonly [number, number][]
  render: (level: number, target: string) => ReactElement
}

// Each presence phase replaces the base transition. Keep the original probes
// available and let the phase tests opt into per-property timings within each phase.
const explicitPhaseTiming =
  typeof location !== 'undefined' &&
  new URLSearchParams(location.search).has('phaseTiming')

const probes: Probe[] = [
  {
    id: '01',
    label: 'Fade',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        opacity={level ? 0.2 : 1}
      />
    ),
  },
  {
    id: '02',
    label: 'Zoom',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        scale={level ? 1.5 : 1}
      />
    ),
  },
  {
    id: '03',
    label: 'Move horizontally',
    render: (level, target) => (
      <Square testID={target} size={40} bg="blue-600" transition="quick" x={level * 50} />
    ),
  },
  {
    id: '04',
    label: 'Move vertically',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        y={level * -30}
      />
    ),
  },
  {
    id: '05',
    label: 'Turn',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        rotate={level ? '45deg' : '0deg'}
      />
    ),
  },
  {
    id: '06',
    label: 'Compose transforms',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        x={level * 20}
        rotate={level ? '15deg' : '0deg'}
        scale={level ? 1.2 : 1}
        opacity={level ? 0.7 : 1}
      />
    ),
  },
  {
    id: '07',
    label: 'Stretch horizontally',
    render: (level, target) => (
      <View
        testID={target}
        height={40}
        bg="blue-600"
        transition="quick"
        width={level ? 150 : 40}
      />
    ),
  },
  {
    id: '08',
    label: 'Stretch vertically',
    render: (level, target) => (
      <View
        testID={target}
        width={40}
        bg="blue-600"
        transition="quick"
        height={level ? 80 : 40}
      />
    ),
  },
  {
    id: '09',
    label: 'Resize',
    render: (level, target) => (
      <View
        testID={target}
        bg="blue-600"
        transition="quick"
        width={level ? 100 : 40}
        height={level ? 60 : 40}
      />
    ),
  },
  {
    id: '10',
    label: 'Round corners',
    render: (level, target) => (
      <View
        testID={target}
        width={40}
        height={40}
        bg="blue-600"
        transition="quick"
        borderRadius={level * 20}
      />
    ),
  },
  {
    id: '11',
    label: 'Tint surface',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        transition="quick"
        bg={level ? 'red-600' : 'blue-600'}
      />
    ),
  },
  {
    id: '12',
    label: 'Tint text',
    render: (level, target) => (
      <Text
        testID={target}
        transition="quick"
        color={level ? 'red-700 dark:red-300' : 'blue-700 dark:blue-300'}
      >
        Sample text
      </Text>
    ),
  },
  {
    id: '13',
    label: 'Tint border',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        borderWidth={3}
        borderColor={level ? 'red-600' : 'blue-600'}
      />
    ),
  },
  {
    id: '14',
    label: 'Bouncy spring',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="bouncy"
        scale={level ? 1.5 : 1}
      />
    ),
  },
  {
    id: '15',
    label: 'Lazy spring',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="lazy"
        scale={level ? 1.5 : 1}
      />
    ),
  },
  {
    id: '16',
    label: 'Quick spring',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        scale={level ? 1.5 : 1}
      />
    ),
  },
  {
    id: '17',
    label: 'Tune the spring',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{
          preset: 'quick',
          spring: { mass: 0.5, damping: 5, stiffness: 100 },
        }}
        scale={level ? 1.5 : 1}
      />
    ),
  },
  {
    id: '18',
    label: 'Short fade',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="100ms"
        opacity={level ? 0.3 : 1}
      />
    ),
  },
  {
    id: '19',
    label: 'Preset fade',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        opacity={level ? 0.3 : 1}
      />
    ),
  },
  {
    id: '20',
    label: 'Delayed fade',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ delay: 300, preset: 'quick' }}
        opacity={level ? 0.3 : 1}
      />
    ),
  },
  {
    id: '21',
    label: 'Mount with a spring',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition="bouncy"
        scale="enter:0.5"
        opacity="enter:0"
      />
    ),
  },
  {
    id: '22',
    label: 'Unmount with a spring',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition="bouncy"
        scale="exit:0.5"
        opacity="exit:0"
      />
    ),
  },
  {
    id: '23',
    label: 'Slide on mount and unmount',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition="bouncy"
        y="enter:-20px exit:20px"
        scale="enter:0.5 exit:0.5"
        opacity="enter:0 exit:0"
      />
    ),
  },
  {
    id: '24',
    label: 'Reverse a spring repeatedly',
    phases: [
      [45, 0],
      [90, 1],
      [135, 0],
      [180, 1],
    ],
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        scale={level ? 1.5 : 1}
      />
    ),
  },
  {
    id: '25',
    label: 'Change destination mid-flight',
    phases: [[150, 2]],
    render: (level, target) => (
      <Square testID={target} size={40} bg="blue-600" transition="lazy" x={50 * level} />
    ),
  },
  {
    id: '26',
    label: 'Animate only alpha',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ properties: 'opacity', preset: 'quick' }}
        scale={level ? 1.5 : 1}
        opacity={level ? 0.3 : 1}
      />
    ),
  },
  {
    id: '27',
    label: 'Low damping',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ spring: { damping: 8, stiffness: 80 }, preset: 'quick' }}
        scale={level ? 1.5 : 1}
      />
    ),
  },
  {
    id: '28',
    label: 'Rotate, scale, round and fade',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="bouncy"
        scale={level ? 1.3 : 1}
        rotate={level ? '30deg' : '0deg'}
        borderRadius={level ? 20 : 4}
        opacity={level ? 0.5 : 1}
      />
    ),
  },
  {
    id: '29',
    label: 'Nest two transitions',
    render: (level) => (
      <Square
        testID="scenario-29-outer"
        size={64}
        scale={level ? 1.2 : 1}
        bg="green-600"
        transition="quick"
      >
        <Square
          size={30}
          bg="blue-600"
          transition="bouncy"
          testID="scenario-29-inner"
          opacity={level ? 0.5 : 1}
        />
      </Square>
    ),
  },
  {
    id: '30',
    label: 'Zoom on hover',
    render: (_level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="quick"
        scale="hover:1.2"
      />
    ),
  },
  {
    id: '31',
    label: 'Tune two properties',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ scale: 'bouncy', opacity: 'lazy', preset: 'quick' }}
        scale={level ? 1.5 : 1}
        opacity={level ? 0.3 : 1}
      />
    ),
  },
  {
    id: '32',
    label: 'Interrupt two curves',
    phases: [[140, 2]],
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ scale: 'bouncy', opacity: 'lazy', preset: 'quick' }}
        x={level * 30}
        scale={1 + level * 0.3}
        opacity={[1, 0.5, 0.2][level]}
      />
    ),
  },
  {
    id: '33',
    label: 'Mix timing and spring',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ opacity: 'quick', borderRadius: 'lazy', preset: 'bouncy' }}
        scale={level ? 1.4 : 1}
        borderRadius={level ? 20 : 4}
        opacity={level ? 0.4 : 1}
      />
    ),
  },
  {
    id: '34',
    label: 'Change geometry and paint together',
    render: (level, target) => (
      <View
        testID={target}
        transition={{
          scale: 'bouncy',
          opacity: 'lazy',
          width: 'lazy',
          height: 'lazy',
          borderRadius: 'bouncy',
          backgroundColor: '200ms',
          preset: 'quick',
        }}
        width={level ? 80 : 40}
        height={level ? 60 : 40}
        rotate={level ? '15deg' : '0deg'}
        borderRadius={level ? 16 : 4}
        scale={level ? 1.2 : 1}
        opacity={level ? 0.7 : 1}
        bg={level ? 'red-600' : 'blue-600'}
      />
    ),
  },
  {
    id: '35',
    label: 'Reverse independent curves',
    phases: [
      [50, 0],
      [100, 1],
      [150, 0],
      [200, 1],
    ],
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ scale: 'bouncy', opacity: 'lazy', preset: 'quick' }}
        x={40 * level}
        scale={level ? 1.5 : 1}
        opacity={level ? 0.3 : 1}
      />
    ),
  },
  {
    id: '36',
    label: 'Sample a 500ms transition',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition="500ms"
        scale={level ? 1.5 : 1}
        opacity={level ? 0.2 : 1}
      />
    ),
  },
  {
    id: '37',
    label: 'Reveal a bar',
    presence: true,
    initiallyHidden: true,
    render: (_level, target) => (
      <View
        key={target}
        testID={target}
        bg="blue-600"
        transition="lazy"
        width={100}
        height={20}
        scaleX="enter:0"
        opacity="enter:0"
      />
    ),
  },
  {
    id: '38',
    label: 'Object property overrides',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        transition={{ backgroundColor: '200ms', opacity: '200ms', preset: 'quick' }}
        y={-10 * level}
        scale={level ? 1.3 : 1}
        opacity={level ? 0.5 : 1}
        bg={level ? 'red-600' : 'blue-600'}
      />
    ),
  },
  {
    id: '39',
    label: 'String property overrides',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        transition="quick, opacity 200ms, background-color 200ms"
        y={-10 * level}
        scale={level ? 1.3 : 1}
        opacity={level ? 0.5 : 1}
        bg={level ? 'red-600' : 'blue-600'}
      />
    ),
  },
  {
    id: '40',
    label: 'Omit the default curve',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ opacity: '500ms' }}
        scale={level ? 1.3 : 1}
        opacity={level ? 0.5 : 1}
      />
    ),
  },
  {
    id: '41',
    label: 'Delay independent curves',
    render: (level, target) => (
      <Square
        testID={target}
        size={40}
        bg="blue-600"
        transition={{
          preset: 'quick',
          opacity: { delay: 300, duration: '500ms' },
          delay: 300,
        }}
        scale={level ? 1.3 : 1}
        opacity={level ? 0.5 : 1}
      />
    ),
  },
  {
    id: '42',
    label: 'Long enter, short exit',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ enter: '500ms', exit: '100ms' }}
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '43',
    label: 'Override enter',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ enter: '500ms', duration: '100ms' }}
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '44',
    label: 'Override exit',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ exit: '500ms', duration: '100ms' }}
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '45',
    label: 'Update while present',
    presence: true,
    render: (level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ enter: '300ms', exit: '100ms', duration: '500ms' }}
        opacity={level ? '0.5 enter:0 exit:0' : '1 enter:0 exit:0'}
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '46',
    label: 'Override alpha for both phases',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={
          explicitPhaseTiming
            ? {
                enter: { duration: '300ms', opacity: '500ms' },
                exit: { duration: '100ms', opacity: '500ms' },
              }
            : { enter: '300ms', exit: '100ms', opacity: '500ms' }
        }
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '47',
    label: 'Delay both phases',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={
          explicitPhaseTiming
            ? {
                enter: { duration: '300ms', delay: 200 },
                exit: { duration: '100ms', delay: 200 },
              }
            : { enter: '300ms', exit: '100ms', delay: 200 }
        }
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '48',
    label: 'List exit properties',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ properties: 'opacity, transform', duration: '500ms' }}
        opacity="exit:0"
        scale="exit:0.5"
      />
    ),
  },
  {
    id: '49',
    label: 'List enter and exit properties',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ properties: 'opacity, transform', duration: '500ms' }}
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
        y="exit:20px"
      />
    ),
  },
  {
    id: '50',
    label: 'Compare phase durations',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ exit: '1000ms', enter: '200ms' }}
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '51',
    label: 'One millisecond exit',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ duration: 1 }}
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
  {
    id: '52',
    label: 'Override preset duration',
    presence: true,
    render: (_level, target) => (
      <Square
        key={target}
        testID={target}
        size={40}
        bg="blue-600"
        transition={{ duration: 50, preset: 'medium' }}
        opacity="enter:0 exit:0"
        scale="enter:0.5 exit:0.5"
      />
    ),
  },
]

function Control({ probe }: { probe: Probe }) {
  const [level, setLevel] = useState(0)
  const [present, setPresent] = useState(!probe.initiallyHidden)
  const timers = useRef<ReturnType<typeof setTimeout>[]>([])
  useEffect(() => () => timers.current.forEach(clearTimeout), [])
  const prefix = `scenario-${probe.id}`
  const preview = probe.render(level, `${prefix}-target`)
  function change() {
    timers.current.forEach(clearTimeout)
    if (probe.presence) {
      setPresent((value) => !value)
    } else if (probe.phases) {
      setLevel(1)
      timers.current = probe.phases.map(([delay, value]) =>
        setTimeout(() => setLevel(value), delay)
      )
    } else {
      setLevel((value) => 1 - value)
    }
  }
  return (
    <XStack minHeight={50} gap="3" alignItems="center">
      {probe.id === '30' ? (
        <Paragraph>{probe.label}</Paragraph>
      ) : (
        <Button size="sm" testID={`${prefix}-trigger`} onPress={change}>
          {probe.label}
        </Button>
      )}
      {probe.id === '45' && (
        <Button
          testID="scenario-45-trigger-prop"
          onPress={() => setLevel((value) => 1 - value)}
        >
          Change opacity
        </Button>
      )}
      {probe.presence ? <AnimatePresence>{present && preview}</AnimatePresence> : preview}
    </XStack>
  )
}

export function AnimationComprehensiveCase() {
  return (
    <YStack flex={1} overflow="scroll" gap="2" padding="2">
      <H2>Animation probes</H2>
      {probes.map((probe) => (
        <Control key={probe.id} probe={probe} />
      ))}
    </YStack>
  )
}
