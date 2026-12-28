import { useEffect, useState } from 'react'
import {
  Paragraph,
  Tooltip,
  TooltipGroup,
  XStack,
  YStack,
  styled,
  withStaticProperties,
} from 'thestralui'

const scope = 'clobber-tooltip'
const captions = ['Alpha label one', 'Beta label two which is longer', 'Gamma three']
function loadSkin() {
  const Content = styled(Tooltip.Content, { backgroundColor: 'red', padding: 0 })
  withStaticProperties(Tooltip, { Content })
}
export function TooltipStaticClobberCase() {
  const [anchor, change] = useState<number | null>(null)
  useEffect(() => {
    const harness = window as Window & { __clobberTooltip?: typeof loadSkin }
    harness.__clobberTooltip = loadSkin
    return () => {
      delete harness.__clobberTooltip
    }
  }, [])
  return (
    <YStack flex={1} justify="center" items="center" bg="background">
      <TooltipGroup delay={{ open: 0, close: 150 }}>
        <Tooltip scope={scope} open={anchor !== null} offset={16} placement="bottom">
          <XStack>
            {captions.map((caption, index) => (
              <Tooltip.Trigger scope={scope} key={caption} asChild="except-style">
                <YStack
                  data-testid={`clobber-icon-${index}`}
                  role="button"
                  aria-label={`${index} ${caption}`}
                  width={30}
                  height={30}
                  items="center"
                  justify="center"
                  rounded="2"
                  bg="color-4"
                  onMouseEnter={() => change(index)}
                  onMouseLeave={() =>
                    change((current) => (current === index ? null : current))
                  }
                >
                  <Paragraph size="1">{index}</Paragraph>
                </YStack>
              </Tooltip.Trigger>
            ))}
          </XStack>
          <Tooltip.Content
            animatePosition
            transition={{
              preset: 'quickest',
              enter: 'quickest',
              exit: '0ms',
              properties: 'transform, opacity',
            }}
            opacity="1 enter:0 exit:0"
            y="0 enter:-3px exit:-3px"
          >
            <Paragraph size="2">{anchor === null ? '' : captions[anchor]}</Paragraph>
          </Tooltip.Content>
        </Tooltip>
      </TooltipGroup>
    </YStack>
  )
}
