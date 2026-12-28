import { ChevronRight, Star, Trash } from '@thestralui/local-icons'
import { ListItem, Theme, YStack } from 'thestralui'

const rowLabels: Record<string, [string, string]> = {
  default: ['Default', 'Default list item'],
  accent: ['Accent', 'Accent brand tint list item'],
  light: ['<Theme ="light"/>', 'Forcing light theme'],
  dark: ['<Theme ="dark"/>', 'Forcing dark theme'],
  'light-accent': ['<Theme name="accent">', 'light + accent = light_accent brand tint'],
  'dark-accent': ['<Theme name="accent">', 'dark + accent = dark_accent brand tint'],
}
function Row({ name }: { name: string }) {
  return (
    <ListItem
      id={`themed-list-item-${name}`}
      title={rowLabels[name][0]}
      subTitle={rowLabels[name][1]}
      icon={ChevronRight}
      size="sm"
      borderRadius="3"
    />
  )
}
export function ThemedListItem() {
  return (
    <YStack role="list" gap="2">
      <Row name="default" />
      <Theme name="accent">
        <Row name="accent" />
      </Theme>
      {(['light', 'dark'] as const).map((scheme) => (
        <Theme name={scheme} key={scheme}>
          <Row name={scheme} />
          <Theme name="accent">
            <Row name={`${scheme}-accent`} />
          </Theme>
        </Theme>
      ))}
      <ListItem
        id="themed-list-item-outlined"
        variant="outlined"
        title="Outlined"
        subTitle="Using variant prop"
        icon={Star}
        size="sm"
      />
      <ListItem.Apply color="red-600 dark:red-300">
        <ListItem
          id="themed-list-item-apply-color"
          title="With Apply color"
          icon={Trash}
          size="sm"
        />
      </ListItem.Apply>
      <ListItem.Apply variant="outlined" size="xs">
        <ListItem
          id="themed-list-item-apply-variant"
          title="With Apply variant"
          icon={Star}
        />
      </ListItem.Apply>
      {/* icons take one resolved colour, so pin the scheme instead of a dark: variant */}
      <Theme name="light">
        <ListItem id="themed-list-item-child-icon" size="xl" color="red-700">
          <ListItem.Icon>
            <Star />
          </ListItem.Icon>
          <ListItem.Text>Explicit icon child</ListItem.Text>
        </ListItem>
      </Theme>
      <ListItem
        id="themed-list-item-explicit-spacing"
        padding={0}
        paddingHorizontal={0}
        paddingVertical="3"
      >
        Spacing
      </ListItem>
    </YStack>
  )
}
