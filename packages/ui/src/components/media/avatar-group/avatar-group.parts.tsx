'use client'

import { useLook } from '../../../behaviors/control-mode/use-look'
import { useDirection } from '../../../hooks/use-direction'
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
  const type = useControlTypography('label')
  if (!people.length) return null

  const count = Number.isFinite(limit) ? Math.max(1, Math.floor(limit)) : 3
  const visible = people.slice(0, count)
  const remaining = people.length - visible.length
  const names = large || visible.some(({ initials }) => Array.from(initials).length > 3)
  const overflow =
    remaining > 0 &&
    (more?.(remaining) ??
      `Show ${numberFormat({}, props.locale ?? pageLanguage?.()).format(remaining)} more ${remaining === 1 ? 'member' : 'members'}`)

  return (
    <View
      testID={testID}
      style={props.style}
      direction={direction}
      flexDirection={names ? 'column' : 'row'}
      flexWrap="wrap"
      alignItems={names ? 'flex-start' : 'center'}
      gap={6}
    >
      {visible.map(({ id, name, initials, uri }) =>
        names ? (
          <Text key={id} {...type.text} maxWidth="100%" color="color">
            {name}
          </Text>
        ) : (
          <Avatar
            key={id}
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
        )
      )}
      {overflow !== false && (
        <Button
          native={system}
          variant="bordered"
          maxWidth="100%"
          disabled={disabled}
          textProps={isWeb ? { style: { unicodeBidi: 'plaintext' } } : undefined}
          testID={testID && testID + '-more'}
          onPress={showAll}
        >
          {overflow}
        </Button>
      )}
    </View>
  )
}
