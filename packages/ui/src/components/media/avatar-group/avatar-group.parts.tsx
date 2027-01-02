'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDirection } from '../../../hooks/use-direction'
import { useWindowDimensions } from '../../../hooks/use-window-dimensions'
import { isWeb } from '../../../runtime/environment'
import { pageLanguage } from '../../../runtime/ports/input-controls'
import { numberFormat } from '../../../runtime/numberFormat.model'
import { useAccessibleLayout } from '../../../styling/media/useAccessibleLayout'
import { Text, View } from '../../../styling/types/native-view'
import { useControlTypography } from '../../../styling/typography/useControlTypography'
import { Button } from '../../actions/button/button.skin'
import { Avatar } from '../avatar'
import type { AvatarGroupProps } from './avatar-group.types'

export function AvatarGroup(props: AvatarGroupProps) {
  const { people, limit = 3, more, disabled, showAll, testID } = props
  const system = useLook(props.native)
  const direction = useDirection(props.direction)
  const large = useAccessibleLayout()
  const { fontScale } = useWindowDimensions()
  const type = useControlTypography('label')
  if (!people.length) return null

  const count = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 3
  const visible = people.slice(0, count)
  const remaining = people.length - visible.length
  const names = large || visible.some(({ initials }) => Array.from(initials).length > 3)
  const locale = props.locale ?? pageLanguage?.()
  const countText = numberFormat({}, locale).format(remaining)
  const compact =
    remaining < 1000
      ? countText
      : numberFormat({ notation: 'compact', maximumFractionDigits: 0 }, locale).format(
          remaining
        )
  const scale = isWeb ? (large ? 2 : 1) : fontScale || 1
  const deviceButton = system && !isWeb
  const diameter =
    !isWeb && !names
      ? 48
      : Math.ceil(Math.max(48, 32 * scale, (compact.length + 1) * 11 * scale + 10))

  return (
    <View
      testID={testID}
      style={props.style}
      direction={direction}
      flexDirection={names ? 'column' : 'row'}
      flexWrap="wrap"
      alignItems={names ? 'flex-start' : 'center'}
      gap={names ? 6 : 0}
      paddingInlineEnd={names ? 0 : 12}
    >
      {visible.map(({ id, name, initials, uri }, index) =>
        names ? (
          <Text key={id} {...type.text} maxWidth="100%" color="color">
            {name}
          </Text>
        ) : (
          <View
            key={id}
            position="relative"
            borderRadius={999}
            padding={2}
            backgroundColor="background"
            marginInlineEnd={index + 1 < people.length ? -12 : 0}
          >
            <Avatar
              circular
              size={48}
              accessible
              role="img"
              aria-label={name}
              testID={testID && testID + '-' + id}
              backgroundColor="color/10"
            >
              {uri && <Avatar.Image src={uri} alt="" aria-hidden accessible={false} />}
              <Avatar.Fallback aria-hidden alignItems="center" justifyContent="center">
                <Text {...type.text} color="color">
                  {initials}
                </Text>
              </Avatar.Fallback>
            </Avatar>
          </View>
        )
      )}
      {remaining > 0 && (
        <View
          direction="ltr"
          position="relative"
          borderRadius={999}
          padding={2}
          backgroundColor="background"
        >
          {/* Plain native actions keep their hit target without UIKit or
              Material enlarging or dimming the count inside the circle. */}
          {deviceButton && (
            <View
              position="absolute"
              inset={2}
              pointerEvents="none"
              aria-hidden
              alignItems="center"
              justifyContent="center"
              borderRadius={999}
              backgroundColor={disabled ? 'color/10' : 'color'}
            >
              <Text
                {...type.text}
                color={disabled ? 'color/75' : 'background'}
                numberOfLines={1}
                adjustsFontSizeToFit
              >
                {`+${compact}`}
              </Text>
            </View>
          )}
          <Button
            native={system}
            circular={!deviceButton}
            size={deviceButton ? 'sm' : 'xl'}
            style={{
              width: diameter,
              height: diameter,
              minWidth: diameter,
              minHeight: diameter,
              maxWidth: diameter,
              maxHeight: diameter,
            }}
            variant={deviceButton ? 'quiet' : 'filled'}
            disabled={disabled}
            aria-label={
              more?.(remaining) ??
              `Show ${countText} more ${remaining === 1 ? 'member' : 'members'}`
            }
            textProps={
              isWeb
                ? {
                    style: {
                      direction: 'ltr',
                      unicodeBidi: 'isolate',
                      whiteSpace: 'nowrap',
                    },
                  }
                : undefined
            }
            testID={testID && testID + '-more'}
            onPress={showAll}
          >
            {deviceButton ? ' ' : `+${compact}`}
          </Button>
        </View>
      )}
    </View>
  )
}
