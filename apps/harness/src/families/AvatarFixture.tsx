import { Avatar, useThemeName, XStack } from 'thestralui'

import avatarMark from './avatar-mark.svg'

export function AvatarFixture() {
  const dark = useThemeName().startsWith('dark')
  return (
    <XStack gap="3">
      {['First profile', 'Second profile'].map((label, index) => (
        <Avatar key={label} size={index === 0 ? '24' : '20'} circular>
          <Avatar.Image
            src={avatarMark}
            alt={label}
            filter={dark ? 'invert(1)' : 'none'}
          />
          <Avatar.Fallback
            delay={index === 0 ? undefined : 600}
            backgroundColor="color-4"
          />
        </Avatar>
      ))}
    </XStack>
  )
}
