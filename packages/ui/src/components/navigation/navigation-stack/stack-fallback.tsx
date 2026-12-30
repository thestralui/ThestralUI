import { ThestralUIProvider as renderer } from '../../../runtime/ports/component-host'
import { halfExtent, navRadius, navSpace } from './navigation-stack.model'
import { normalizeColor } from '../../../runtime/environment'
import { Path, Svg } from '../../../runtime/ports/vector'
import { useTypography } from '../../../styling/typography/typographyContext'
import { useTypographyOptions } from '../../../styling/typography/typographyOptions'
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentProps,
  type ComponentRef,
} from 'react'
import type {
  TextLayoutEvent,
  TextProps,
  TextStyle,
} from '../../../styling/ports/native-host'
import { NavigationDirection } from './navigation-layout'
import { SafeAreaInsetsContext, SafeAreaView } from './navigation-safe-area'
import {
  enterKeyType,
  hideSearchKeyboard,
  I18nManager,
  PortraitImage,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from './navigation-primitives'
import { useNativeNavigationTheme } from './use-native-navigation-theme'
import { NavigationButton } from '../navigation-bar/navigation-button'
import { secondaryNavigationInk } from './navigation-colors'
import { navigationHintColor } from './navigation-label-color'
import type {
  NavigationAction,
  NavigationBarProps,
  NavigationItem,
  NavigationSearchFieldProps,
  NavigationToolbarProps,
} from './stack-types'

const styles = {
  edge: { flexShrink: 0, borderColor: 'transparent' },
  bar: {
    get minHeight() {
      return Platform.OS === 'web' ? 60 : 64
    },
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    get paddingLeft() {
      return Platform.OS === 'web' ? navSpace.four : navSpace.two
    },
    get paddingRight() {
      return Platform.OS === 'web' ? navSpace.four : navSpace.two
    },
    paddingTop: navSpace.one,
    paddingBottom: navSpace.one,
    gap: navSpace.one,
  },
  group: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexWrap: 'wrap',
    flexShrink: 1,
    gap: navSpace.two,
  },
  portraitGroup: { paddingEnd: navSpace.three, gap: navSpace.twoAndHalf },
  inlinePair: { flexWrap: 'nowrap', flexShrink: 0 },
  toolbar: {
    justifyContent: 'space-evenly',
    paddingTop: navSpace.oneAndHalf,
    paddingBottom: navSpace.oneAndHalf,
  },
  title: {
    flexBasis: 0,
    flexGrow: 1,
    flexShrink: 1,
    minWidth: 0,
    paddingLeft: navSpace.two,
    paddingRight: navSpace.two,
    paddingTop: navSpace.oneAndHalf,
    paddingBottom: navSpace.oneAndHalf,
  },
  action: {
    flexDirection: 'row',
    flexShrink: 1,
    paddingLeft: navSpace.three,
    paddingRight: navSpace.three,
  },
  iconAction: { width: 48, paddingLeft: 0, paddingRight: 0 },
  iconValue: { paddingLeft: navSpace.oneAndHalf, paddingRight: navSpace.oneAndHalf },
  prominent: { paddingLeft: navSpace.seven, paddingRight: navSpace.seven, minWidth: 112 },
  label: { textAlign: 'center', flexShrink: 1 },
  menu: {
    borderWidth: 1,
    borderRadius: navRadius.menu,
    padding: navSpace.one,
    gap: navSpace.half,
  },
  search: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: navSpace.oneAndHalf,
    paddingLeft: navSpace.four,
    paddingRight: navSpace.four,
    paddingTop: navSpace.oneAndHalf,
    paddingBottom: navSpace.oneAndHalf,
  },
  stackedSearch: {
    paddingLeft: navSpace.six,
    paddingRight: navSpace.six,
    paddingTop: navSpace.one,
    paddingBottom: navSpace.four,
  },
  command: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 1,
    gap: navSpace.one,
    minHeight: 32,
    minWidth: 32,
    paddingHorizontal: navSpace.oneAndHalf,
    borderRadius: navRadius.action,
  },
  input: {
    flex: 1,
    minWidth: 0,
    get minHeight() {
      return Platform.OS === 'web' ? 44 : 52
    },
    paddingLeft: navSpace.fieldInset,
    paddingRight: navSpace.fieldInset,
    borderWidth: 2,
    get borderRadius() {
      return Platform.OS === 'web' ? navRadius.row : navRadius.capsule
    },
  },
} as const

function NavigationSymbol({
  name,
  size,
  color,
}: {
  name: 'down' | 'back' | 'forward' | 'search'
  size: number
  color: string
}) {
  const paths = {
    search: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
    down: 'M4 8l8 8 8-8',
    back: 'M20 12H4m7-7-7 7 7 7',
    forward: 'M4 12h16m-7-7 7 7-7 7',
  }
  return (
    <Svg width={size} height={size} viewBox="0 0 24 24" fill="none" aria-hidden>
      <Path
        d={paths[name]}
        stroke={color}
        strokeWidth={2.2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </Svg>
  )
}

// Draw only supplied artwork. A system Back button owns its own disclosure.
function materialCircle(action: Partial<NavigationAction>) {
  const circle = action.symbolGlass
  if (
    Platform.OS !== 'android' ||
    !action.icon ||
    action.portrait ||
    action.value !== undefined ||
    !circle ||
    !Number.isFinite(circle.diameter) ||
    circle.diameter <= 0
  )
    return
  return circle
}

function Action({
  action,
  back,
  prominent,
  expanded,
  onFocusChange,
  foregroundColor,
  menuItem,
  showBackLabel,
}: {
  action: Omit<NavigationAction, 'id'> & { id?: string }
  back?: boolean
  showBackLabel?: boolean
  prominent?: boolean
  menuItem?: boolean
  expanded?: boolean
  onFocusChange?: (focused: boolean) => void
  foregroundColor?: string
}) {
  const {
    theme: { colors },
    surfaces,
  } = useNativeNavigationTheme()
  const [pressed, setPressed] = useState(false)
  const circle = !menuItem && !prominent && !back ? materialCircle(action) : undefined
  // Preserve the outer focus stroke inside the fixed compact action slot.
  const diameter = circle
    ? Math.min(circle.diameter, styles.iconAction.width - navSpace.one)
    : 0
  const compactBalance =
    Platform.OS === 'android' &&
    action.value !== undefined &&
    action.compactValue &&
    !menuItem &&
    !prominent
  const label = useTypography(
    action.value !== undefined && action.compactValue ? 'footnote' : 'label'
  )
  const arrow = useTypography(showBackLabel ? 'body' : 'title')
  const direction = useContext(NavigationDirection)
  const rtl = direction ? direction === 'rtl' : I18nManager.isRTL
  const [failedURI, setFailedURI] = useState<string>()
  const portrait = action.portrait
  const android = Platform.OS === 'android'
  const size = android ? portrait?.size : undefined
  const edge =
    size !== undefined && Number.isFinite(size) && size > 0 ? size : navSpace.portrait
  const radius = portrait?.cornerRadius
  const roundCorner = halfExtent(edge)
  const corner =
    radius !== undefined && Number.isFinite(radius)
      ? Math.max(0, Math.min(roundCorner, radius))
      : roundCorner
  // Leave the focus stroke outside the image. A circular outer clip would
  // otherwise shave the corners off a large square portrait.
  const target = Math.max(48, edge + navSpace.one)
  const clipRadius = android && portrait ? corner + halfExtent(target - edge) : undefined
  const iconOnly = !!(
    portrait ||
    (action.icon && !action.value && !menuItem) ||
    (back && !showBackLabel)
  )
  const labelStyle = [
    styles.label,
    label.style,
    { color: prominent ? colors.card : (foregroundColor ?? colors.text) },
  ]
  return (
    <NavigationButton
      accessibilityRole="button"
      accessibilityLabel={action.label}
      accessibilityState={{
        selected: action.selected,
        disabled: action.disabled,
        expanded,
      }}
      testID={action.id}
      disabled={action.disabled}
      selected={action.selected}
      circular={iconOnly && clipRadius === undefined}
      clipAction
      clipRadius={clipRadius}
      tonal={action.value !== undefined && !compactBalance}
      onInsetPressChange={compactBalance ? setPressed : undefined}
      foregroundColor={circle?.foregroundColor ?? foregroundColor}
      foregroundRipple={!!circle}
      prominent={prominent}
      onPress={action.onPress}
      onFocusChange={onFocusChange}
      style={[
        styles.action,
        iconOnly && styles.iconAction,
        android &&
          !!action.icon &&
          action.value !== undefined &&
          !menuItem &&
          styles.iconValue,
        action.value !== undefined && {
          gap: navSpace.one,
          borderWidth: 1,
          borderStyle: 'solid',
        },
        compactBalance && { paddingLeft: 0, paddingRight: 0, borderWidth: navSpace.half },
        portrait && { width: target, height: target, borderRadius: navRadius.action },
        menuItem && {
          alignSelf: 'stretch',
          justifyContent: 'flex-start',
          gap: navSpace.two,
        },
        showBackLabel && { gap: navSpace.oneAndHalf },
        prominent && styles.prominent,
      ]}
    >
      {portrait ? (
        <View
          style={{
            width: edge,
            height: edge,
            borderRadius: corner,
            borderWidth: 1,
            borderColor: colors.primary,
            overflow: 'hidden',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          {portrait.uri && failedURI !== portrait.uri ? (
            <PortraitImage
              uri={portrait.uri}
              onError={() => setFailedURI(portrait.uri)}
            />
          ) : (
            <Text {...label.textProps} style={labelStyle}>
              {portrait.initials}
            </Text>
          )}
        </View>
      ) : menuItem ? (
        <>
          {action.icon}
          <Text {...label.textProps} style={[labelStyle, { textAlign: 'left' }]}>
            {action.label}
          </Text>
        </>
      ) : circle ? (
        <View
          pointerEvents="none"
          style={{
            width: diameter,
            height: diameter,
            borderRadius: halfExtent(diameter),
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: circle.tint,
            borderWidth: navSpace.pixel,
            borderColor: normalizeColor(circle.foregroundColor, 0.12),
          }}
        >
          {action.icon}
        </View>
      ) : compactBalance ? (
        <View
          pointerEvents="none"
          style={[
            {
              paddingHorizontal: navSpace.two,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: navSpace.one,
              minHeight: 40,
              minWidth: 48,
              flexShrink: 1,
              borderRadius: navRadius.action,
              borderWidth: 1,
              borderColor: foregroundColor ?? colors.inactive,
              backgroundColor: foregroundColor
                ? normalizeColor(foregroundColor, pressed ? 0.2 : 0.12)
                : pressed
                  ? surfaces.press
                  : surfaces.selected,
            },
          ]}
        >
          {action.icon}
          <Text {...label.textProps} style={labelStyle}>
            {action.value}
          </Text>
        </View>
      ) : action.value !== undefined ? (
        <>
          {action.icon}
          <Text {...label.textProps} style={labelStyle}>
            {action.value}
          </Text>
        </>
      ) : (
        (action.icon ??
        (back ? (
          <>
            <NavigationSymbol
              name={rtl ? 'forward' : 'back'}
              size={arrow.size}
              color={foregroundColor ?? colors.text}
            />
            {showBackLabel && (
              <Text {...label.textProps} style={labelStyle}>
                {action.label}
              </Text>
            )}
          </>
        ) : (
          <Text {...label.textProps} style={labelStyle}>
            {action.label}
          </Text>
        )))
      )}
    </NavigationButton>
  )
}

function Item({ item, prominent }: { item: NavigationItem; prominent?: boolean }) {
  const [expanded, setExpanded] = useState(false)
  const {
    theme: { colors },
  } = useNativeNavigationTheme()
  if ('control' in item) return item.control
  if (!('actions' in item)) return <Action action={item} prominent={prominent} />
  return (
    <View>
      <Action
        action={{ ...item, onPress: () => setExpanded(!expanded) }}
        expanded={expanded}
      />
      {expanded && (
        <View
          style={[
            styles.menu,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {item.actions.map((action) => (
            <Action
              key={action.id}
              menuItem
              action={{
                ...action,
                onPress() {
                  setExpanded(false)
                  action.onPress()
                },
              }}
            />
          ))}
        </View>
      )}
    </View>
  )
}

export function DrawnNavigationBar({
  title,
  minimumTopInset = 0,
  subtitle,
  titleMenu,
  titleRole,
  backgroundColor,
  foregroundColor,
  largeTitle,
  back,
  leading,
  trailing,
  columnStyle,
  compactTitle,
  toolbarSlot,
}: NavigationBarProps & {
  columnStyle?: ComponentProps<typeof View>['style']
  compactTitle?: boolean
  toolbarSlot?: ReactNode
}) {
  const {
    theme: { colors },
  } = useNativeNavigationTheme()
  const heading = useTypography(
    titleRole ??
      (compactTitle ? (largeTitle ? 'title' : 'label') : largeTitle ? 'display' : 'title')
  )
  const { width, fontScale } = useWindowDimensions()
  // Android's native inset update arrives after attachment. The provider already
  // has the status bar height when a route mounts or swaps its header.
  const insets = useContext(SafeAreaInsetsContext)
  const top =
    Platform.OS === 'android' && insets && Number.isFinite(insets.top)
      ? Math.max(0, insets.top, Number.isFinite(minimumTopInset) ? minimumTopInset : 0)
      : undefined
  // A native dialog can cover the bar for an entire rotation. Android can
  // retain the old side navigation inset on the covered Fabric safe view
  // after the provider has returned to portrait. Refresh that host only for
  // plain titles, leaving menus, editors and accessory state attached.
  const edgeKey =
    Platform.OS === 'android' &&
    insets &&
    !titleMenu &&
    !leading?.length &&
    !trailing?.length &&
    !toolbarSlot
      ? `${insets.left}/${insets.right}`
      : undefined
  const direction = useContext(NavigationDirection)
  const [paneWidth, setPaneWidth] = useState(0)
  // The window can still describe the previous orientation while a
  // system dialog covers this route. Size a plain Back bar against the
  // committed pane and preserve its reading order on reattachment.
  const measurePane = edgeKey != null && !!back && !columnStyle
  const available = measurePane && paneWidth > 0 ? paneWidth : width
  const caption = useTypography('caption')
  // The text style already carries the preview scale. An adjacent vector
  // needs the same system multiplier and role limit as its native text.
  function disclosureSize(role: typeof heading) {
    const multiplier =
      Platform.OS === 'android'
        ? Math.min(fontScale || 1, role.maxFontSizeMultiplier || Infinity)
        : 1
    return role.size * 0.78 * multiplier
  }
  const compoundTitle =
    (Platform.OS === 'web' || Platform.OS === 'android') &&
    !!titleMenu &&
    !!trailing?.length
  const requiredWidth = compoundTitle
    ? Math.max(heading.size, caption.size) * 12
    : heading.size * 9
  const compactDetail =
    Platform.OS === 'web' && width < 320 && !!back && !!subtitle && !!trailing?.length
  // A lone icon and a portrait have known widths. At large text sizes,
  // keep them beside the title when eight em still fit between the targets.
  // Wider controls or a narrow pane retain the full-width title row.
  const first = leading?.[0]
  const last = trailing?.[0]
  const titleWidth = requiredWidth * (fontScale || 1)
  const compactIcons =
    Platform.OS === 'android' &&
    compoundTitle &&
    width < titleWidth &&
    !columnStyle &&
    !back &&
    !toolbarSlot &&
    leading?.length === 1 &&
    first &&
    'icon' in first &&
    !!first.icon &&
    !first.value &&
    !first.portrait &&
    trailing?.length === 1 &&
    last &&
    'portrait' in last &&
    !!last.portrait &&
    width >=
      48 +
        Math.max(48, (last.portrait.size ?? navSpace.portrait) + navSpace.one) +
        navSpace.one * 3 +
        Math.max(heading.size, caption.size) * (fontScale || 1) * 8
  // Keep the enlarged disclosure on the same line in the narrow column
  // between a leading icon and a portrait. Preserve the two touch targets
  // and the menu's focus stroke by sharing space with its inner padding.
  const compactDisclosure = compactIcons && fontScale > 1
  const disclosureGap = compactDisclosure ? navSpace.half : navSpace.disclosureGap
  // A short translation can fit next to Back even at the largest type size.
  // Measure the full-width line first. Keep the two gutters and the 48 dp
  // Back target intact, including when the pane resizes under a dialog.
  const [plainTitle, setPlainTitle] = useState<{ key: string; width: number }>()
  const measureTitle = measurePane && !subtitle && available < titleWidth
  const titleKey = measureTitle
    ? `${heading.family}/${heading.weight}/${heading.size}/${heading.letterSpacing}/${fontScale}/${title}`
    : undefined
  const fitsBesideBack =
    plainTitle &&
    plainTitle.key === titleKey &&
    plainTitle.width + styles.iconAction.width + navSpace.one + 4 * navSpace.two <=
      available
  const separateTitle =
    !columnStyle &&
    !compactIcons &&
    !fitsBesideBack &&
    (compactDetail || available < titleWidth)
  // A percentage basis in a wrapping row can be measured before its
  // parent has a definite width during a covered configuration change.
  // Give a lone title and Back their own rows with a definite cross axis.
  const stackedBack = measurePane && separateTitle
  const titleLine = stackedBack
    ? ({ flexBasis: 'auto', flexGrow: 0, alignSelf: 'stretch' } as const)
    : separateTitle && ({ flexBasis: '100%' } as const)
  // Move the title's inset to the leading edge only when it shares a
  // row with a single symbol. Use only logical edges here so Android cannot
  // remap physical padding over the leading inset in a mirrored header.
  const insetLeading =
    !compactIcons &&
    !separateTitle &&
    !columnStyle &&
    !back &&
    !!titleMenu &&
    leading?.length === 1 &&
    first &&
    'symbolGlass' in first &&
    materialCircle(first)
  const portraitGroup =
    Platform.OS === 'android' &&
    trailing?.some((item) => 'portrait' in item && !!item.portrait)
  // Let the flexible title take the remaining width. Yoga can wrap a pair
  // inside its own measured width after rounding a fractional label advance.
  const inlinePair =
    portraitGroup &&
    !separateTitle &&
    trailing?.length === 2 &&
    trailing.some((item) => 'value' in item && item.value !== undefined)
  const [menuOpen, setMenuOpen] = useState(false)
  const titleView =
    subtitle || titleMenu ? (
      <View
        style={[
          styles.title,
          titleLine,
          insetLeading && {
            paddingLeft: undefined,
            paddingRight: undefined,
            paddingStart: 0,
            paddingEnd: navSpace.two,
          },
          compactIcons && { paddingLeft: 0, paddingRight: 0 },
          columnStyle && { paddingHorizontal: 0, paddingLeft: 0, paddingRight: 0 },
        ]}
      >
        {titleMenu ? (
          <NavigationButton
            accessibilityRole="button"
            accessibilityLabel={titleMenu.label}
            foregroundColor={foregroundColor}
            accessibilityState={{ expanded: menuOpen }}
            testID={titleMenu.id}
            style={{
              alignSelf: 'flex-start',
              alignItems: 'flex-start',
              paddingHorizontal: compactDisclosure ? navSpace.half : navSpace.one,
              borderRadius: navRadius.small,
            }}
            onPress={() => setMenuOpen(!menuOpen)}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: disclosureGap,
              }}
            >
              <Text
                {...heading.textProps}
                accessibilityRole="header"
                style={[
                  heading.style,
                  { color: foregroundColor ?? colors.text, flexShrink: 1 },
                ]}
              >
                {title}
              </Text>
              {(!subtitle || titleMenu.disclosureLine !== 'subtitle') && (
                <NavigationSymbol
                  name="down"
                  size={disclosureSize(heading)}
                  color={foregroundColor ?? colors.text}
                />
              )}
            </View>
            {subtitle && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: disclosureGap,
                }}
              >
                <Text
                  {...caption.textProps}
                  style={[
                    caption.style,
                    { color: secondaryNavigationInk(colors), flexShrink: 1 },
                  ]}
                >
                  {subtitle}
                </Text>
                {titleMenu.disclosureLine === 'subtitle' && (
                  <NavigationSymbol
                    name="down"
                    size={disclosureSize(caption)}
                    color={secondaryNavigationInk(colors)}
                  />
                )}
              </View>
            )}
          </NavigationButton>
        ) : (
          <>
            <Text
              {...heading.textProps}
              accessibilityRole="header"
              style={[heading.style, { color: foregroundColor ?? colors.text }]}
            >
              {title}
            </Text>
            <Text
              {...caption.textProps}
              style={[caption.style, { color: secondaryNavigationInk(colors) }]}
            >
              {subtitle}
            </Text>
          </>
        )}
        {menuOpen && titleMenu && (
          <View
            style={[
              styles.menu,
              { borderColor: colors.border, backgroundColor: colors.card },
            ]}
          >
            {titleMenu.actions.map((action) => (
              <Action
                key={action.id}
                menuItem
                action={{
                  ...action,
                  onPress: () => {
                    setMenuOpen(false)
                    action.onPress()
                  },
                }}
              />
            ))}
          </View>
        )}
      </View>
    ) : (
      <Text
        {...heading.textProps}
        accessibilityRole="header"
        {...(titleKey &&
          stackedBack && {
            onTextLayout: ({ nativeEvent: { lines } }: TextLayoutEvent) => {
              if (lines.length !== 1 || !(lines[0].width > 0)) return
              const width = Math.ceil(lines[0].width)
              setPlainTitle((previous) =>
                previous?.key === titleKey && previous.width === width
                  ? previous
                  : { key: titleKey, width }
              )
            },
          })}
        style={[
          styles.title,
          heading.style,
          titleLine,
          columnStyle && { paddingHorizontal: 0, paddingLeft: 0, paddingRight: 0 },
          { color: foregroundColor ?? colors.text },
        ]}
      >
        {title}
      </Text>
    )
  return (
    <SafeAreaView
      key={edgeKey}
      edges={top == null ? ['top', 'left', 'right'] : ['left', 'right']}
      style={[
        styles.edge,
        {
          paddingTop: top,
          backgroundColor: backgroundColor ?? colors.card,
          // The bar may switch to a solid surface in response to the scroll
          // that revealed a reader target. Keep that scroll viewport stable.
          borderBottomWidth:
            backgroundColor && Platform.OS !== 'android' ? 0 : StyleSheet.hairlineWidth,
          borderColor:
            backgroundColor && Platform.OS === 'android' ? 'transparent' : colors.border,
        },
      ]}
    >
      <View
        onLayout={
          measurePane
            ? ({ nativeEvent }) => setPaneWidth(nativeEvent.layout.width)
            : undefined
        }
        style={[
          styles.bar,
          insetLeading && {
            paddingLeft: undefined,
            paddingRight: undefined,
            paddingStart: navSpace.four,
            paddingEnd: navSpace.two,
          },
          measurePane && { direction: direction ?? (I18nManager.isRTL ? 'rtl' : 'ltr') },
          stackedBack && {
            flexDirection: 'column',
            flexWrap: 'nowrap',
            alignItems: 'flex-start',
          },
          columnStyle,
          compactIcons && {
            paddingLeft: navSpace.one,
            paddingRight: navSpace.one,
            gap: navSpace.half,
          },
        ]}
      >
        {separateTitle && titleView}
        {back && (
          <Action
            action={back}
            foregroundColor={foregroundColor}
            back
            showBackLabel={!!columnStyle}
          />
        )}
        {leading?.map((item) => (
          <Item key={item.id} item={item} />
        ))}
        {!separateTitle && titleView}
        {!!trailing?.length && (
          <View
            style={[
              styles.group,
              portraitGroup && styles.portraitGroup,
              compactIcons && { paddingEnd: 0 },
              inlinePair && styles.inlinePair,
            ]}
          >
            {trailing.map((item) => (
              <Item key={item.id} item={item} />
            ))}
          </View>
        )}
        {toolbarSlot}
      </View>
    </SafeAreaView>
  )
}

export function ToolbarGroups({ groups }: Pick<NavigationToolbarProps, 'groups'>) {
  return groups
    .filter((group) => group.length)
    .map((group) => (
      <View key={group[0].id} style={styles.group}>
        {group.map((item) => (
          <Item
            key={item.id}
            item={item}
            prominent={groups.length === 1 && group.length === 1}
          />
        ))}
      </View>
    ))
}

export function DrawnNavigationToolbar({ groups, hidden }: NavigationToolbarProps) {
  const {
    theme: { colors },
  } = useNativeNavigationTheme()
  if (hidden) return null
  return (
    <SafeAreaView
      edges={['bottom', 'left', 'right']}
      style={[
        styles.edge,
        {
          backgroundColor: colors.card,
          borderTopWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
        },
      ]}
    >
      <View accessibilityRole="toolbar" style={[styles.bar, styles.toolbar]}>
        <ToolbarGroups groups={groups} />
      </View>
    </SafeAreaView>
  )
}

export function DrawnSearchField({
  value,
  onChangeText,
  label,
  placeholder,
  autoFocus,
  onFocusChange,
  onSubmit,
  submitKey,
  testID,
  dismissLabel,
  dismissTestID,
  dismissOnChange,
  accessory,
  placement,
  backgroundColor,
  foregroundColor,
}: NavigationSearchFieldProps) {
  const {
    theme: { colors },
    surfaces,
  } = useNativeNavigationTheme()
  const input = useTypography('body')
  const ref = useRef<ComponentRef<typeof TextInput>>(null)
  const searchRow = useRef<ComponentRef<typeof View>>(null)
  const previousScope = useRef(dismissOnChange)
  const focusOwner = useRef<'input' | 'dismiss' | null>(null)
  const [commandPressed, setCommandPressed] = useState(false)
  const restoring = useRef(false)
  const active = useRef(false)
  const pendingBlur = useRef<number | undefined>(undefined)
  const [focus, setFocus] = useState<'idle' | 'restored' | 'editing'>('idle')
  const [hovered, setHovered] = useState(false)
  const android = Platform.OS === 'android'
  const stacked = android && placement === 'stacked'
  const androidDismiss = android && !!dismissLabel
  const commandType = useTypography('footnote')
  const { scale = 1 } = useTypographyOptions()
  const { width, fontScale } = useWindowDimensions()
  const [fieldWidth, setFieldWidth] = useState<number>()
  const space = fieldWidth ?? width
  // A compact editor keeps the full prompt as a hint and the accessory's
  // accessible name. This also works in a narrow pane on a large tablet.
  const inputScale = Math.min(fontScale, input.maxFontSizeMultiplier || Infinity)
  const compact = android && space < input.size * inputScale * 18
  const iconOnly = compact && !!accessory?.icon
  // The command can take nearly half the row. Use the actual EditText
  // width and Android's shaped hint, keeping the command's hit area stable.
  const [editorWidth, setEditorWidth] = useState(0)
  const [prompt, setPrompt] = useState<{ key: string; width: number }>()
  const promptKey =
    android && !compact && placeholder && placeholder !== label
      ? `${input.family}/${input.weight}/${input.size}/${input.letterSpacing}/${inputScale}/${placeholder}`
      : undefined
  const shortPrompt =
    compact ||
    (prompt && prompt.key === promptKey && editorWidth > 0 && prompt.width > editorWidth)
  const focused = focus !== 'idle'
  const editing = focus === 'editing'
  const ink = secondaryNavigationInk(colors)
  const surface = {
    backgroundColor: hovered ? surfaces.hover : surfaces.selected,
    borderColor: focused ? colors.text : colors.border,
  }
  // An inset outline preserves the full 48 dp editor and command hit regions.
  const outline = focused ? navSpace.half : navSpace.pixel
  const searchIconSize = navSpace.five
  // A standalone icon stays on the fixed search grid. Beside a label, SVG
  // artwork needs the same preview and user multipliers as the native text.
  const commandScale =
    android && !iconOnly
      ? Math.min(fontScale, commandType.maxFontSizeMultiplier || Infinity) *
        (scale > 0 && Number.isFinite(scale) ? scale : 1)
      : 1
  const searchIconGap = navSpace.two
  const searchPadding = navSpace.three
  // A long dismissal can take the full row because the editor has a zero
  // flex basis. Let the action wrap before it consumes the editor's hit area.
  const editorMinimum =
    editing && androidDismiss
      ? 48 +
        searchIconSize +
        searchIconGap +
        2 * (searchPadding + (stacked ? 0 : styles.input.borderWidth))
      : 0
  function updateFocus(next: typeof focus) {
    setFocus(next)
    const editing = next === 'editing'
    if (androidDismiss && active.current === editing) return
    active.current = editing
    onFocusChange?.(editing)
  }
  function endEditing() {
    focusOwner.current = null
    updateFocus('idle')
  }
  function transferFocus(owner: 'input' | 'dismiss', next: boolean) {
    if (next) {
      focusOwner.current = owner
      if (owner === 'input') updateFocus(restoring.current ? 'restored' : 'editing')
      return
    }
    if (!androidDismiss) return endEditing()
    if (focusOwner.current !== owner) return
    focusOwner.current = null
    // Only the focus returned by Close is silent. A new hardware or reader
    // visit after leaving the field can begin editing without a press.
    if (owner === 'input') restoring.current = false
    // The input blurs before the native focus event for its adjacent Close action.
    if (pendingBlur.current !== undefined) renderer.cancelFrame(pendingBlur.current)
    pendingBlur.current = renderer.requestFrame(() => {
      pendingBlur.current = undefined
      if (focusOwner.current) return
      if (active.current && searchRow.current) hideSearchKeyboard?.(searchRow.current)
      endEditing()
    })
  }
  function resumeEditing() {
    if (!restoring.current) return
    restoring.current = false
    updateFocus('editing')
  }
  function dismiss() {
    // Android returns focus to the input when its focused sibling disappears.
    // Keep the field available to hardware navigation without reopening editing.
    if (androidDismiss && focusOwner.current === 'dismiss') {
      restoring.current = true
      ref.current?.focus()
      // Blurring the restored editor hands focus to the first control in
      // the window, which can be in a separate navigation pane. Dismiss
      // only the IME when the Android host supports that operation.
      if (searchRow.current && hideSearchKeyboard?.(searchRow.current, true)) {
        endEditing()
        return
      }
    }
    ref.current?.blur()
    if (androidDismiss) endEditing()
  }
  useEffect(
    () => () => {
      if (pendingBlur.current !== undefined) renderer.cancelFrame(pendingBlur.current)
    },
    []
  )
  useEffect(() => {
    if (previousScope.current === dismissOnChange) return
    previousScope.current = dismissOnChange
    dismiss()
  })
  const editorStyle = android
    ? ({
        borderWidth: 0,
        paddingLeft: 0,
        paddingRight: 0,
        paddingVertical: 0,
        // Android scales sp nonlinearly. Reserve the requested line as a minimum
        // and let EditText measure mixed-script hints and input with its own font.
        lineHeight: undefined,
        minHeight: Math.max(48, Math.ceil(input.lineHeight * inputScale)),
        includeFontPadding: true,
        textAlignVertical: 'center',
      } satisfies TextStyle)
    : surface
  const editor = (
    <TextInput
      {...input.textProps}
      ref={ref}
      accessibilityRole="search"
      accessibilityLabel={label}
      testID={testID}
      value={value}
      placeholder={shortPrompt ? label : (placeholder ?? label)}
      {...(android && {
        onLayout: (event) => setEditorWidth(event.nativeEvent.layout.width),
      })}
      {...(shortPrompt && placeholder !== label && { accessibilityHint: placeholder })}
      placeholderTextColor={
        android ? navigationHintColor(ink, surface.backgroundColor) : ink
      }
      style={[styles.input, input.style, { color: colors.text }, editorStyle]}
      {...(Platform.OS === 'web'
        ? {
            onMouseEnter: () => setHovered(true),
            onMouseLeave: () => setHovered(false),
          }
        : {
            onPointerEnter: () => setHovered(true),
            onPointerLeave: () => setHovered(false),
          })}
      {...(Platform.OS === 'android' && { underlineColorAndroid: 'transparent' })}
      autoFocus={autoFocus}
      returnKeyType={android && submitKey === 'return' ? enterKeyType() : 'search'}
      {...(Platform.OS === 'android' && { onPressIn: resumeEditing })}
      onChangeText={(next) => {
        resumeEditing()
        onChangeText(next)
      }}
      onFocus={() => transferFocus('input', true)}
      onBlur={() => transferFocus('input', false)}
      onKeyPress={(event) => {
        if (event.nativeEvent.key === 'Escape') dismiss()
      }}
      onSubmitEditing={(event) => onSubmit?.(event.nativeEvent.text)}
    />
  )
  const command = accessory && !editing && (
    <>
      {typeof accessory.icon === 'function'
        ? accessory.icon(searchIconSize * commandScale)
        : accessory.icon}
      {!iconOnly && (
        <Text
          {...commandType.textProps}
          style={[commandType.style, styles.label, { color: colors.text }]}
        >
          {accessory.label}
        </Text>
      )}
    </>
  )
  return (
    <View
      // Android sorts overlapping siblings horizontally for Tab traversal.
      // Keep the row ahead of full-width results, with separate child targets.
      collapsable={android ? false : undefined}
      ref={androidDismiss ? searchRow : undefined}
      style={
        stacked
          ? [styles.search, styles.stackedSearch, { backgroundColor }]
          : styles.search
      }
    >
      {android ? (
        <View
          onLayout={(event) => setFieldWidth(event.nativeEvent.layout.width)}
          style={[
            styles.input,
            surface,
            stacked && {
              minHeight: 48,
              borderWidth: 0,
              outlineWidth: outline,
              outlineColor: surface.borderColor,
              outlineOffset: -outline,
              borderRadius: navRadius.action,
            },
            {
              flexDirection: 'row',
              alignItems: 'center',
              minWidth: editorMinimum,
              gap: searchIconGap,
              paddingLeft: undefined,
              paddingRight: undefined,
              paddingStart: searchPadding,
              paddingEnd: accessory && !editing ? navSpace.half : searchPadding,
            },
          ]}
        >
          <NavigationSymbol name="search" size={searchIconSize} color={ink} />
          {editor}
          {promptKey && !value && prompt?.key !== promptKey && (
            <Text
              {...input.textProps}
              {...({
                accessible: false,
                'aria-hidden': true,
                pointerEvents: 'none',
                onTextLayout: ({ nativeEvent: { lines } }) => {
                  const width = Math.ceil(
                    lines.reduce((sum, line) => sum + line.width, 0)
                  )
                  if (width > 0) setPrompt({ key: promptKey, width })
                },
              } satisfies TextProps)}
              style={[input.style, { position: 'absolute', opacity: 0 }]}
            >
              {placeholder}
            </Text>
          )}
          {accessory && !editing && (
            <NavigationButton
              accessibilityRole="button"
              accessibilityLabel={accessory.label}
              testID={accessory.id}
              onPress={accessory.onPress}
              circular={iconOnly}
              onInsetPressChange={stacked ? setCommandPressed : undefined}
              style={{
                flexDirection: 'row',
                gap: navSpace.one,
                paddingHorizontal: iconOnly || stacked ? 0 : navSpace.two,
                maxWidth: '48%',
              }}
            >
              {stacked ? (
                <View
                  pointerEvents="none"
                  style={[
                    styles.command,
                    {
                      backgroundColor: normalizeColor(
                        colors.text,
                        commandPressed ? 0.22 : 0.12
                      ),
                    },
                  ]}
                >
                  {command}
                </View>
              ) : (
                command
              )}
            </NavigationButton>
          )}
        </View>
      ) : (
        editor
      )}
      {editing && dismissLabel && (
        <Action
          foregroundColor={stacked ? foregroundColor : undefined}
          onFocusChange={
            androidDismiss ? (next) => transferFocus('dismiss', next) : undefined
          }
          action={{
            id: dismissTestID,
            label: dismissLabel,
            onPress: dismiss,
          }}
        />
      )}
    </View>
  )
}
