import {
  useTab,
  useTabContent,
  useTabs,
  useTabsList,
  type TabsActivationMode,
} from '@thestralui/tabs-headless'

const entries = ['alpha', 'beta', 'gamma']
type TabsState = ReturnType<typeof useTabs>

function Trigger({
  name,
  mode,
  state,
}: {
  name: string
  mode: TabsActivationMode
  state: TabsState
}) {
  const { tabProps } = useTab({
    value: name,
    selectedValue: state.value,
    baseId: state.baseId,
    activationMode: mode,
    onChange: state.setValue,
    disabled: name === 'gamma',
  })
  const { onPress, ...button } = tabProps
  return (
    <button
      className="fixture-control"
      type="button"
      {...button}
      data-testid={`${mode}-tab-${name}`}
      onClick={(event) => onPress(event.nativeEvent)}
    >
      {name}
    </button>
  )
}

function Panel({
  name,
  mode,
  state,
}: {
  name: string
  mode: TabsActivationMode
  state: TabsState
}) {
  const { contentProps, shouldMount } = useTabContent({
    baseId: state.baseId,
    value: name,
    selectedValue: state.value,
    orientation: 'horizontal',
  })
  return shouldMount ? (
    <div {...contentProps} data-testid={`${mode}-content-${name}`}>
      {name}
    </div>
  ) : null
}

function TabSet({ mode }: { mode: TabsActivationMode }) {
  const state = useTabs({
    defaultValue: entries[0],
    activationMode: mode,
    orientation: 'horizontal',
  })
  const { listProps } = useTabsList({ orientation: 'horizontal' })
  return (
    <section {...state.tabsProps} data-testid={mode + '-root'}>
      <div {...listProps} aria-label={mode + ' activation'}>
        {entries.map((name) => (
          <Trigger key={name} name={name} mode={mode} state={state} />
        ))}
      </div>
      {entries.map((name) => (
        <Panel key={name} name={name} mode={mode} state={state} />
      ))}
      <output data-testid={mode + '-selected'}>selected: {state.value}</output>
    </section>
  )
}

export function TabsHeadlessCase() {
  return (
    <main>
      <TabSet mode="automatic" />
      <TabSet mode="manual" />
    </main>
  )
}
