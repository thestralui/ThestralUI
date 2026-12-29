import { createStyledHOC } from '../../../styling/createStyledHOC'
import { getTokenValue } from '../../../styling/config'
import { styled } from '../../../styling/styled'
import { withStaticProperties } from '../../../styling/withStaticProperties'
import type { Token } from '../../../styling/types/types'
import { YStack } from '../../layout/stack'
import { StyleSheet } from '../../../styling/ports/native-host'
import { warnIfOpaqueGlassTint } from './warn-if-opaque-glass-tint'
import { isAndroid } from '../../../runtime/environment'
import { resolveControl, guardDrawnControl } from '../../../runtime/ports/control-mode'
import { MaterialSurface } from './material-surface.native'
import { materialFrame } from './material-frame.native'
import { hasGlassAction, isGlassEnabled, withPressFeedback } from './material'
import { loadGlassModules } from '../../../styling/ports/glass-modules'
import { nativeGlassLayout, useMaterialColor } from '../../../hooks/native-appearance'
import { useReduceTransparency } from '../../../hooks/material-transparency.native'
import type { GlassComponent, GlassGroupProps, GlassProps } from './glass.types'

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
    const { GlassView, usesSystemMaterial } = loadGlassModules()
    const reduced = useReduceTransparency(solidColor != null)
    const tintColor = useMaterialColor(
      reduced && solidColor != null ? solidColor : materialColor
    )
    if (process.env.NODE_ENV !== 'production' && !reduced)
      warnIfOpaqueGlassTint(materialColor, tintColor, opaqueTint)
    return (
      <GlassView
        {...props}
        {...(usesSystemMaterial && { materialCorners })}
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
  const { GlassContainer } = loadGlassModules()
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
    const systemMaterial = loadGlassModules().usesSystemMaterial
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
