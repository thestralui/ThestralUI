import {
  createStyledHOC,
  getTokenValue,
  styled,
  withStaticProperties,
} from '@thestralui/core'
import type { Token } from '@thestralui/core'
import { YStack } from '@thestralui/stacks'
import { StyleSheet } from 'react-native'
import { warnIfOpaqueGlassTint } from './warnIfOpaqueGlassTint'
import { isAndroid, resolveControl, guardDrawnControl } from '@thestralui/constants'
import { MaterialSurface } from './MaterialSurface.native'
import { materialFrame } from './materialFrame.native'
import { hasGlassAction, isGlassEnabled, withPressFeedback } from './material'
import { loadGlassModules } from './nativeModules'
import { nativeGlassLayout, useMaterialColor } from './nativeAppearance'
import { useReduceTransparency } from './materialTransparency.native'
import type { GlassComponent, GlassGroupProps, GlassProps } from './types'

const hosts = loadGlassModules()
const { GlassView, GlassContainer } = hosts
const Frame = styled(YStack, { displayName: 'Glass' })
const Group = styled(YStack, { displayName: 'GlassGroup' })

const LiquidFrame = materialFrame(
  function Liquid({
    materialColor,
    materialCorners,
    solidColor,
    opaqueTint,
    materialAppearance,
    nativePressFeedback: _nativePressFeedback,
    ...props
  }) {
    const reduced = useReduceTransparency(solidColor != null)
    const tintColor = useMaterialColor(
      reduced && solidColor != null ? solidColor : materialColor
    )
    if (process.env.NODE_ENV !== 'production' && !reduced)
      warnIfOpaqueGlassTint(materialColor, tintColor, opaqueTint)
    return (
      <GlassView
        {...props}
        {...(hosts.usesSystemMaterial && { materialCorners })}
        tintColor={tintColor}
        colorScheme={materialAppearance}
      />
    )
  },
  [
    'materialColor',
    'solidColor',
    'materialAppearance',
    'opaqueTint',
    'glassEffectStyle',
    'isInteractive',
    'nativePressFeedback',
  ],
  false,
  true,
  undefined,
  true
)

function NativeGlassGroup({ style, ...props }: any) {
  return (
    <GlassContainer
      {...props}
      style={nativeGlassLayout(StyleSheet.flatten(style) ?? {})}
    />
  )
}

function MaterialGroup(props: React.ComponentProps<typeof Group>) {
  const entry = resolveControl('GlassGroup')
  if (entry.kind !== 'drawn' || !guardDrawnControl('GlassGroup', entry.reason))
    return null
  return <Group {...props} />
}

const GlassGroup = createStyledHOC(Group, ({ spacing, ...rest }: GlassGroupProps, ref) =>
  isAndroid ? (
    <MaterialGroup {...rest} ref={ref as any} />
  ) : (
    <Group
      {...rest}
      ref={ref as any}
      render={
        <NativeGlassGroup
          spacing={
            typeof spacing === 'string'
              ? getTokenValue(spacing as Token, 'space')
              : (spacing ?? 0)
          }
        />
      }
    />
  )
)

export const Glass: GlassComponent = withStaticProperties(
  createStyledHOC(Frame, (props: GlassProps, ref) => {
    if (isAndroid) return <MaterialSurface {...props} ref={ref} />
    const {
      glassStyle = 'regular',
      tint,
      surface,
      opaqueTint,
      interactive = false,
      children,
      ...rest
    } = props
    const responds = interactive && hasGlassAction(rest, children) && isGlassEnabled(rest)
    const systemMaterial = hosts.usesSystemMaterial
    return (
      <LiquidFrame
        {...withPressFeedback(rest, responds && systemMaterial)}
        ref={ref}
        glassEffectStyle={glassStyle}
        isInteractive={responds}
        nativePressFeedback={responds && !systemMaterial}
        materialColor={tint}
        solidColor={surface}
        opaqueTint={opaqueTint}
      >
        {children}
      </LiquidFrame>
    )
  }),
  { Group: GlassGroup }
)
