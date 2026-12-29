import { getDefaultThestralUIConfig } from '@thestralui/test-config'
import { createThestralUI, ThestralUIProvider, Text, styled } from 'thestralui/styling'
import { Anchor, EnsureFlexed } from 'thestralui'
import { Circle, Square } from '@thestralui/ui/components/layout/shapes/index'
import { Spacer } from '@thestralui/ui/components/layout/spacer/index'
import { Separator } from '@thestralui/ui/components/layout/separator/index'
import { Spinner } from '@thestralui/ui/components/feedback/spinner/index'
import { VisuallyHidden } from '@thestralui/ui/components/typography/visually-hidden/index'
import { Progress } from '@thestralui/ui/components/feedback/progress/index'
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'

const config = createThestralUI(getDefaultThestralUIConfig('web'))
const root = createRoot(document.body.appendChild(document.createElement('main')))
const Ring = styled(Spinner, { displayName: 'Ring' })
const Ink = styled(Spinner, { displayName: 'Ink', color: 'tomato' })
const Tint = styled(Ink, { displayName: 'Tint' })
export let measurable = false
export let pressed = 0

export function showStrokes() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <Ring color="rgb(144, 32, 10)" />
        <Ink color="teal" />
        <Tint color="rgb(11, 33, 44)" />
        <Ring color="red" />
      </ThestralUIProvider>
    )
  )
}

export function show() {
  flushSync(() =>
    root.render(
      <ThestralUIProvider config={config}>
        <div id="language" dir="auto">
          <EnsureFlexed
            id="sample"
            ref={(node) => {
              if (node) measurable = typeof node.measure === 'function'
            }}
          />
          مرحبا
        </div>
        <EnsureFlexed>
          <button type="button" id="ghost">
            Invisible
          </button>
        </EnsureFlexed>
        <Separator id="rule" role="none" vertical />
        <Text render="p" id="dots">
          One
          <Square id="square" size={10} backgroundColor="teal" />
          two
          <Circle id="circle" size={10} backgroundColor="orange" />
          three
        </Text>
        <Text render="p" id="gap">
          Left
          <Spacer id="space" size={16} direction="horizontal" />
          Right
        </Text>
        <Text render="p" id="links">
          Before
          <Anchor id="inline" fontSize={10} href="#home">
            I
          </Anchor>
          After
        </Text>
        <div style={{ display: 'flex', width: 100 }}>
          <Text id="narrow">chrysanthemumchrysanthemum</Text>
        </div>
        <div id="hidden" style={{ width: 90, display: 'flex', flexDirection: 'column' }}>
          <VisuallyHidden preserveDimensions>
            Large translated label with spaces
          </VisuallyHidden>
        </div>
        <div id="shown" style={{ width: 90, display: 'flex', flexDirection: 'column' }}>
          <VisuallyHidden visible>VeryLongAccountIdentifier</VisuallyHidden>
        </div>
        <div id="spin" style={{ width: 20, height: 20, overflow: 'auto' }}>
          <Ring color="rgb(144, 32, 10)" />
        </div>
        <div style={{ padding: 24 }}>
          <Square
            id="small"
            width={10}
            height={10}
            overflow="hidden"
            backgroundColor="teal"
            onPress={() => pressed++}
          />
        </div>
        <Progress
          id="track"
          value={60}
          width={150}
          height={10}
          backgroundColor="lightgray"
        >
          <Progress.Indicator id="bar" height={10} backgroundColor="teal" />
        </Progress>
      </ThestralUIProvider>
    )
  )
}

export function inspect() {
  const node = (id: string) => document.getElementById(id)!
  const css = (id: string) => getComputedStyle(node(id))
  const link = node('inline').getBoundingClientRect()
  const spinner = node('spin').querySelector('svg')!
  const animation = spinner.getAnimations({ subtree: true })[0]
  if (animation) {
    animation.pause()
    animation.currentTime = 93.75
  }
  const selected = window.getSelection()!
  selected.selectAllChildren(node('language'))
  const language = selected.toString()
  selected.removeAllRanges()
  node('ghost').focus()
  return {
    ready: measurable,
    focus: document.activeElement?.id,
    language,
    direction: css('language').direction,
    orientation: node('rule').getAttribute('aria-orientation'),
    dots: ['square', 'circle'].map((id) => [node(id).tagName, css(id).display]),
    space: css('space').display,
    select: css('inline').userSelect,
    overlap: document.elementFromPoint(link.left - 4, link.top + link.height / 2)?.id,
    narrow: node('narrow').offsetWidth,
    reserved: node('hidden').offsetHeight,
    revealed: node('shown').scrollWidth,
    spinner: getComputedStyle(spinner.querySelector('circle')!).stroke,
    scroll: [node('spin').scrollWidth, node('spin').scrollHeight],
    colors: [css('track').backgroundColor, css('bar').backgroundColor],
  }
}
