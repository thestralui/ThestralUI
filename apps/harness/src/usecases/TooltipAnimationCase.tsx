import { useState } from 'react'
import { Button, Paragraph, Tooltip, YStack } from 'thestralui'

export function TooltipAnimationCase() {
  const [opens, count] = useState(0)
  return (
    <YStack gap="6" padding="4" items="center" justify="center">
      <Paragraph testID="show-count">{`Show count: ${opens}`}</Paragraph>
      {(['bottom', 'top', 'right'] as const).map((placement) => {
        const suffix = placement === 'bottom' ? '' : placement === 'top' ? '-2' : '-quick'
        const quick = placement === 'right'
        return (
          <Tooltip
            key={placement}
            placement={placement}
            restMs={0}
            delay={0}
            onOpenChange={(open) => {
              if (placement === 'bottom' && open) count((value) => value + 1)
            }}
          >
            <Tooltip.Trigger asChild>
              <Button
                testID={`tooltip-trigger${suffix}`}
              >{`Open ${placement} hint`}</Button>
            </Tooltip.Trigger>
            <Tooltip.Content
              testID={`tooltip-content${suffix}`}
              opacity="1 enter:0 exit:0"
              y={
                placement === 'bottom'
                  ? '0 enter:-20px exit:-20px'
                  : placement === 'top'
                    ? '0 enter:20px exit:20px'
                    : undefined
              }
              x={quick ? '0 enter:-20px exit:-20px' : undefined}
              transition={
                quick
                  ? { duration: '100ms', properties: 'transform, opacity' }
                  : { preset: 'lazy', properties: 'transform, opacity' }
              }
            >
              <Tooltip.Arrow testID={`tooltip-arrow${suffix}`} size={quick ? 6 : 4} />
              <Paragraph size="2">{`Hint ${placement}`}</Paragraph>
            </Tooltip.Content>
          </Tooltip>
        )
      })}
    </YStack>
  )
}
