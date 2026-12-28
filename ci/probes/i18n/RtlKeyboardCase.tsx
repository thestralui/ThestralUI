import { Menu } from '@thestralui/menu'
import { RovingFocusGroup } from '@thestralui/roving-focus'
import { RadioGroup, Slider, Tabs, ToggleGroup } from 'thestralui'

const dir = 'rtl'
const items = ['first', 'middle', 'last']

export default function RtlKeyboardCase() {
  return (
    <div dir={dir}>
      <RovingFocusGroup orientation="horizontal" dir={dir}>
        {items.map((item) => (
          <RovingFocusGroup.Item key={item} asChild>
            <button data-testid={`RovingFocus-${item}`}>{item}</button>
          </RovingFocusGroup.Item>
        ))}
      </RovingFocusGroup>

      <Tabs dir={dir} defaultValue="middle">
        <Tabs.List>
          {items.map((item) => (
            <Tabs.Tab key={item} value={item} testID={`Tabs-${item}`}>
              {item}
            </Tabs.Tab>
          ))}
        </Tabs.List>
        {items.map((item) => (
          <Tabs.Content key={item} value={item}>
            {item}
          </Tabs.Content>
        ))}
      </Tabs>

      <ToggleGroup type="single" dir={dir} orientation="horizontal">
        {items.map((item) => (
          <ToggleGroup.Item key={item} value={item} testID={`ToggleGroup-${item}`}>
            {item}
          </ToggleGroup.Item>
        ))}
      </ToggleGroup>

      <RadioGroup dir={dir} orientation="horizontal" defaultValue="middle">
        {items.map((item) => (
          <RadioGroup.Item
            key={item}
            value={item}
            aria-label={item}
            testID={`RadioGroup-${item}`}
          />
        ))}
      </RadioGroup>

      <Slider dir={dir} defaultValue={[50]} step={5} width={240}>
        <Slider.Track>
          <Slider.TrackActive />
        </Slider.Track>
        <Slider.Thumb index={0} aria-label="Volume" />
      </Slider>

      <Menu dir={dir}>
        <Menu.Trigger asChild>
          <button>Actions</button>
        </Menu.Trigger>
        <Menu.Portal>
          <Menu.Content>
            <Menu.Sub>
              <Menu.SubTrigger>
                <Menu.ItemTitle>More</Menu.ItemTitle>
              </Menu.SubTrigger>
              <Menu.Portal>
                <Menu.SubContent>
                  <Menu.Item>
                    <Menu.ItemTitle>Copy</Menu.ItemTitle>
                  </Menu.Item>
                </Menu.SubContent>
              </Menu.Portal>
            </Menu.Sub>
          </Menu.Content>
        </Menu.Portal>
      </Menu>
    </div>
  )
}
