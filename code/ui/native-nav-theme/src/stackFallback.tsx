import { navRadius, navSpace } from './navigationMetrics'
import { Path, Svg } from '@thestralui/react-native-svg'
import { useTypography } from '@thestralui/web/typography'
import {
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
  type ComponentRef,
} from 'react'
import type { ViewStyle } from 'react-native'
import { NavigationDirection } from './navigationLayout'
import { SafeAreaView } from './navigationSafeArea'
import {
  I18nManager,
  PortraitImage,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from './navigationPrimitives'
import { useNativeNavigationTheme } from './index'
import { NavigationButton } from './NavigationButton'
import { secondaryNavigationInk } from './navigationColors'
import type {
  NavigationAction,
  NavigationBarProps,
  NavigationItem,
  NavigationSearchFieldProps,
  NavigationToolbarProps,
} from './stackTypes'

const web = Platform.OS === 'web'
const styles = StyleSheet.create({
  edge: { flexShrink: 0, borderColor: 'transparent' },
  bar: {
    minHeight: web ? 60 : 64,
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    paddingLeft: web ? navSpace.four : navSpace.two,
    paddingRight: web ? navSpace.four : navSpace.two,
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
  input: {
    flex: 1,
    minWidth: 0,
    minHeight: web ? 44 : 52,
    paddingLeft: navSpace.fieldInset,
    paddingRight: navSpace.fieldInset,
    borderWidth: 2,
    borderRadius: web ? navRadius.row : navRadius.capsule,
  },
})

function NavigationSymbol({
  name,
  size,
  color,
}: {
  name: 'down' | 'back' | 'forward'
  size: number
  color: string
}) {
  const paths = {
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
  } = useNativeNavigationTheme()
  const label = useTypography(
    action.value !== undefined && action.compactValue ? 'footnote' : 'label'
  )
  const arrow = useTypography(showBackLabel ? 'body' : 'title')
  const direction = useContext(NavigationDirection)
  const rtl = direction ? direction === 'rtl' : I18nManager.isRTL
  const [failedURI, setFailedURI] = useState<string>()
  const portrait = action.portrait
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
      circular={iconOnly}
      tonal={action.value !== undefined}
      foregroundColor={foregroundColor}
      prominent={prominent}
      onPress={action.onPress}
      onFocusChange={onFocusChange}
      style={[
        styles.action,
        iconOnly && styles.iconAction,
        action.value !== undefined && {
          gap: navSpace.one,
          borderWidth: 1,
          borderStyle: 'solid',
        },
        portrait && { width: 48, height: 48, borderRadius: navRadius.action },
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
            width: 32,
            height: 32,
            borderRadius: Math.max(0, Math.min(16, portrait.cornerRadius ?? 16)),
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
  columnStyle?: ViewStyle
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
  const caption = useTypography('caption')
  const compoundTitle =
    (Platform.OS === 'web' || Platform.OS === 'android') &&
    !!titleMenu &&
    !!trailing?.length
  const requiredWidth = compoundTitle
    ? Math.max(heading.size, caption.size) * 12
    : heading.size * 9
  const compactDetail =
    Platform.OS === 'web' && width < 320 && !!back && !!subtitle && !!trailing?.length
  const separateTitle =
    !columnStyle && (compactDetail || width < requiredWidth * (fontScale || 1))
  const [menuOpen, setMenuOpen] = useState(false)
  const titleView =
    subtitle || titleMenu ? (
      <View
        style={[
          styles.title,
          separateTitle && { flexBasis: '100%' },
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
              paddingHorizontal: navSpace.one,
              borderRadius: navRadius.small,
            }}
            onPress={() => setMenuOpen(!menuOpen)}
          >
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: navSpace.disclosureGap,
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
                  size={heading.size * 0.78}
                  color={foregroundColor ?? colors.text}
                />
              )}
            </View>
            {subtitle && (
              <View
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: navSpace.disclosureGap,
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
                    size={caption.size * 0.78}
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
        style={[
          styles.title,
          heading.style,
          separateTitle && { flexBasis: '100%' },
          columnStyle && { paddingHorizontal: 0, paddingLeft: 0, paddingRight: 0 },
          { color: foregroundColor ?? colors.text },
        ]}
      >
        {title}
      </Text>
    )
  return (
    <SafeAreaView
      edges={['top', 'left', 'right']}
      style={[
        styles.edge,
        {
          backgroundColor: backgroundColor ?? colors.card,
          borderBottomWidth: backgroundColor ? 0 : StyleSheet.hairlineWidth,
          borderColor: colors.border,
        },
      ]}
    >
      <View style={[styles.bar, columnStyle]}>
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
          <View style={styles.group}>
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
  testID,
  dismissLabel,
  dismissTestID,
  dismissOnChange,
}: NavigationSearchFieldProps) {
  const {
    theme: { colors },
    surfaces,
  } = useNativeNavigationTheme()
  const input = useTypography('body')
  const ref = useRef<ComponentRef<typeof TextInput>>(null)
  const previousScope = useRef(dismissOnChange)
  const focusOwner = useRef<'input' | 'dismiss' | null>(null)
  const [keyboardDismissed, setKeyboardDismissed] = useState(false)
  const pendingBlur = useRef<number | undefined>(undefined)
  const [focused, setFocused] = useState(false)
  const [hovered, setHovered] = useState(false)
  const androidDismiss = Platform.OS === 'android' && !!dismissLabel
  function endEditing() {
    focusOwner.current = null
    setFocused(false)
    onFocusChange?.(false)
  }
  function transferFocus(owner: 'input' | 'dismiss', next: boolean) {
    if (next) {
      focusOwner.current = owner
      if (owner === 'input') {
        setFocused(true)
        if (!keyboardDismissed) onFocusChange?.(true)
      }
      return
    }
    if (!androidDismiss) return endEditing()
    if (focusOwner.current !== owner) return
    focusOwner.current = null
    // The input blurs before the native focus event for its adjacent Close action.
    if (pendingBlur.current !== undefined) cancelAnimationFrame(pendingBlur.current)
    pendingBlur.current = requestAnimationFrame(() => {
      pendingBlur.current = undefined
      if (!focusOwner.current) endEditing()
    })
  }
  function resumeEditing() {
    if (!keyboardDismissed) return
    setKeyboardDismissed(false)
    setFocused(true)
    onFocusChange?.(true)
  }
  function dismiss() {
    // Android returns focus to the input when its focused sibling disappears.
    // Keep the field available to hardware navigation without reopening editing.
    if (androidDismiss && focusOwner.current === 'dismiss') {
      setKeyboardDismissed(true)
      ref.current?.focus()
    }
    ref.current?.blur()
    if (androidDismiss) endEditing()
  }
  useEffect(
    () => () => {
      if (pendingBlur.current !== undefined) cancelAnimationFrame(pendingBlur.current)
    },
    []
  )
  useEffect(() => {
    if (previousScope.current !== dismissOnChange) ref.current?.blur()
    previousScope.current = dismissOnChange
  }, [dismissOnChange])
  return (
    <View style={styles.search}>
      <TextInput
        {...input.textProps}
        ref={ref}
        accessibilityRole="search"
        accessibilityLabel={label}
        testID={testID}
        value={value}
        placeholder={placeholder ?? label}
        placeholderTextColor={secondaryNavigationInk(colors)}
        style={[
          styles.input,
          input.style,
          {
            color: colors.text,
            backgroundColor: hovered ? surfaces.hover : surfaces.selected,
            borderColor: focused ? colors.text : colors.border,
          },
        ]}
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
        returnKeyType="search"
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
      {focused && !keyboardDismissed && dismissLabel && (
        <Action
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
