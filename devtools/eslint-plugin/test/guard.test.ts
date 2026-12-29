import { RuleTester } from 'eslint'
import { describe, it } from 'vitest'
import plugin, { configs, rules } from '../src/index'

RuleTester.describe = describe
RuleTester.it = it
const tester = new RuleTester({
  languageOptions: {
    ecmaVersion: 'latest',
    sourceType: 'module',
    parserOptions: { ecmaFeatures: { jsx: true } },
  },
})

tester.run('no-foreign-ui', rules['no-foreign-ui'], {
  valid: [
    `import { YStack, Text } from 'thestralui'`,
    `import { FlatList, Platform, StyleSheet } from 'react-native'`,
    { code: `import { View } from 'react-native'`, options: [{ allow: ['View'] }] },
    { code: `import { Button } from '@mui/material'`, options: [{ allow: ['@mui'] }] },
    `import helpers from 'my-mui-helpers'`,
  ],
  invalid: [
    {
      code: `import { View, Text as RNText, Platform } from 'react-native'`,
      errors: [{ messageId: 'rawPrimitive' }, { messageId: 'rawPrimitive' }],
    },
    {
      code: `import { Button } from '@mui/material'`,
      errors: [{ messageId: 'foreignLibrary' }],
    },
    {
      code: `import styled from 'styled-components'`,
      errors: [{ messageId: 'foreignLibrary' }],
    },
    {
      code: `import { Box } from 'legacy-kit/box'`,
      options: [{ packages: ['legacy-kit'] }],
      errors: [{ messageId: 'foreignLibrary' }],
    },
  ],
})

tester.run('no-host-elements', rules['no-host-elements'], {
  valid: [
    `const a = <YStack><Text>hi</Text></YStack>`,
    `const a = <Theme.Provider />`,
    {
      code: `const a = <svg><path d="M0" /></svg>`,
      options: [{ allow: ['svg', 'path'] }],
    },
  ],
  invalid: [
    {
      code: `const a = <div><button>Go</button></div>`,
      errors: [{ messageId: 'hostElement' }, { messageId: 'hostElement' }],
    },
  ],
})

const ui = `import { Button, YStack } from 'thestralui'; import * as T from '@thestralui/ui';`
tester.run('no-style-overrides', rules['no-style-overrides'], {
  valid: [
    `${ui} const a = <YStack p="4" gap="6" bg="blue" />`,
    `${ui} const a = <Button size="lg">Save</Button>`,
    `import { Local } from './local'; const a = <Local style={{ padding: 3 }} className="x" />`,
    `${ui} const a = <YStack width="100%" />`,
  ],
  invalid: [
    {
      code: `${ui} const a = <Button style={{ padding: 3 }} className="x" />`,
      errors: [{ messageId: 'escapeHatch' }, { messageId: 'escapeHatch' }],
    },
    {
      code: `${ui} const a = <YStack p={13} marginTop="12px" />`,
      errors: [{ messageId: 'rawSpacing' }, { messageId: 'rawSpacing' }],
    },
    {
      code: `${ui} const a = <T.Card style={{}} />`,
      errors: [{ messageId: 'escapeHatch' }],
    },
  ],
})

tester.run('require-icon-button-label', rules['require-icon-button-label'], {
  valid: [
    `${ui} const a = <Button icon={Pin} aria-label="Pin" />`,
    `${ui} const a = <Button icon={Pin}><Text>Pin</Text></Button>`,
    `${ui} const a = <Button icon={Pin} aria-labelledby={labelId} />`,
    `${ui} const a = <Button icon={Pin} {...labels} />`,
    `${ui} const a = <Button icon={Pin} id="externally-labelled" />`,
    `${ui} function render(Button) { return <Button icon={Pin} /> }`,
    `import { Button } from './local'; const a = <Button icon={Pin} />`,
  ],
  invalid: [
    {
      code: `import { Button as Action } from '@thestralui/button'; const a = <Action icon={Pin} />`,
      errors: [{ messageId: 'missingLabel' }],
    },
    {
      code: `${ui} const a = <T.Button aria-label=" " iconAfter={Pin}>{/* icon */}</T.Button>`,
      errors: [{ messageId: 'missingLabel' }],
    },
  ],
})

tester.run('strict-tokens', rules['strict-tokens'], {
  valid: [
    `createThestralUI({ ...config, settings: { allowedStyleValues: 'strict' } })`,
    `createThestralUI(config)`,
  ],
  invalid: [
    {
      code: `createThestralUI({ ...config })`,
      errors: [{ messageId: 'notStrict' }],
    },
    {
      code: `createThestralUI({ settings: { allowedStyleValues: 'somewhat-strict' } })`,
      errors: [{ messageId: 'notStrict' }],
    },
  ],
})

const glass = `import { Glass } from '@thestralui/glass';`
tester.run('no-glass-in-list', rules['no-glass-in-list'], {
  valid: [
    `${glass} const a = <Glass><FlatList data={d} renderItem={({ item }) => <Row item={item} />} /></Glass>`,
    `${glass} const a = <Glass.Group>{[1, 2].map((i) => <Text key={i} />)}</Glass.Group>`,
    `${glass} const rows = items.map((i) => ({ id: i }))`,
    `import { Glass } from './local'; const a = <FlatList renderItem={() => <Glass />} />`,
  ],
  invalid: [
    {
      code: `${glass} const a = <FlatList data={d} renderItem={({ item }) => <Glass><Row item={item} /></Glass>} />`,
      errors: [{ messageId: 'glassInList' }],
    },
    {
      code: `${glass} const a = <FlashList renderItem={function Cell() { return <Glass /> }} />`,
      errors: [{ messageId: 'glassInList' }],
    },
    {
      code: `${glass} const a = <SectionList renderSectionHeader={() => <Glass />} />`,
      errors: [{ messageId: 'glassInList' }],
    },
    {
      code: `${glass} const a = <YStack>{items.map((i) => <Glass key={i} />)}</YStack>`,
      errors: [{ messageId: 'glassInList' }],
    },
    {
      code: `import * as G from '@thestralui/glass'; const a = <YStack>{items.map((i) => <Row key={i}><G.Glass /></Row>)}</YStack>`,
      errors: [{ messageId: 'glassInList' }],
    },
  ],
})

tester.run('no-nested-glass', rules['no-nested-glass'], {
  valid: [
    `${glass} const a = <Glass.Group><Glass /><Glass /></Glass.Group>`,
    `${glass} const a = <YStack><Glass /><Glass><Text /></Glass></YStack>`,
    `import { Glass } from './local'; const a = <Glass><Glass /></Glass>`,
  ],
  invalid: [
    {
      code: `${glass} const a = <Glass><YStack><Glass /></YStack></Glass>`,
      errors: [{ messageId: 'nestedGlass' }],
    },
    {
      code: `${glass} const a = <Glass><Glass.Group><Glass /></Glass.Group></Glass>`,
      errors: [{ messageId: 'nestedGlass' }],
    },
    {
      code: `import { Glass as Pane } from '@thestralui/glass'; const a = <Pane>{open && <Pane />}</Pane>`,
      errors: [{ messageId: 'nestedGlass' }],
    },
  ],
})

tester.run('no-layered-glass', rules['no-layered-glass'], {
  valid: [
    `${glass} const Badge = ({ item }) => <Poster><Photo /><Glass position="absolute" insetInlineStart="2" t="2" pointerEvents="none"><Type>{item.badge}</Type></Glass></Poster>`,
    `${glass} const a = <View><Glass position="absolute"><Text>Toolbar</Text></Glass><Feed /></View>`,
    {
      code: `${glass} const Header = () => <Stack><Glass><Row><Text>Title</Text><Text bg="red">Live</Text></Row></Glass><Section bg="surface"><Feed /></Section></Stack>`,
      options: [{ checkLayers: true }],
    },
    `${glass} const a = <Glass position="absolute"><Text>Floating</Text></Glass>`,
    `${glass} const a = <Stack rounded="full"><Glass interactive><Text>Go</Text></Glass></Stack>`,
    `${glass} const a = <Stack bg="blue"><Glass interactive={false}><Text>Title</Text></Glass></Stack>`,
    `${glass} function render(Glass) { return <View bg="blue"><Glass interactive /></View> }`,
    `import { GlassButton } from 'thestralui'; const a = <Stack><GlassButton title="Go" position="absolute" /></Stack>`,
  ],
  invalid: [
    {
      code: `${glass} const a = <Poster><Glass position="absolute" pointerEvents="none"><View /></Glass><Text>Badge</Text></Poster>`,
      errors: [{ messageId: 'backdrop' }],
    },
    {
      code: `${glass} const a = <View><Glass position="absolute" inset={0}><View /></Glass><Title /></View>`,
      errors: [{ messageId: 'backdrop' }],
    },
    {
      code: `${glass} const a = <Stack borderWidth={1}><Glass><Title /></Glass></Stack>`,
      options: [{ checkLayers: true }],
      errors: [{ messageId: 'frame' }],
    },
    {
      code: `${glass} const a = <View><Glass position="absolute" /><Text>Go</Text></View>`,
      errors: [{ messageId: 'backdrop' }],
    },
    {
      code: `import { Glass as Material } from '@thestralui/glass'; function Glass(p) { return <Material {...p}/> } const GlassFill = () => <Glass pos="absolute" />`,
      errors: [{ messageId: 'backdrop' }],
    },
    {
      code: `import * as T from 'thestralui'; const styles = StyleSheet.create({ backing: StyleSheet.absoluteFillObject }); const a = <View><View style={[styles.backing]}><T.Glass /></View><Title /></View>`,
      errors: [{ messageId: 'backdrop' }],
    },
    {
      code: `import { GlassButton as Action } from 'thestralui'; const shell = { borderWidth: 2 }; const a = <View style={[ok && shell]}>{ready && <Action title="Go" />}</View>`,
      errors: [{ messageId: 'frame' }],
    },
    {
      code: `${glass} const a = <View bg="red">{items.map(i => <Glass key={i} interactive />)}</View>`,
      errors: [{ messageId: 'frame' }],
    },
    {
      code: `${glass} const Shell = styled(View, { bg: 'red' }); const a = <Shell><Glass interactive={enabled}><Text>Go</Text></Glass></Shell>`,
      errors: [{ messageId: 'frame' }],
    },
    {
      code: `${glass} const a = <><Glass/><Svg style={StyleSheet.absoluteFill}><Rect fill="white" stroke="gray" /></Svg></>`,
      options: [{ checkLayers: true }],
      errors: [{ messageId: 'layer' }, { messageId: 'layer' }],
    },
    {
      code: `${glass} const a = <><Glass interactive/><View style={{position:'absolute', shadowRadius:2}}/></>`,
      options: [{ checkLayers: true }],
      errors: [{ messageId: 'layer' }],
    },
    {
      code: `${glass} const a = <View><Glass interactive /><Text>Go</Text></View>`,
      options: [{ checkLayers: true }],
      errors: [{ messageId: 'action' }],
    },
    {
      code: `${glass} const a = <Glass outlineWidth={1}><View>{on && <View bg="white" />}</View></Glass>`,
      options: [{ checkLayers: true }],
      errors: [{ messageId: 'paint' }, { messageId: 'layer' }],
    },
  ],
})

describe('configs.app', () => {
  it('turns every guard rule on as an error', () => {
    const app = configs.app
    for (const name of [
      'no-foreign-ui',
      'no-host-elements',
      'no-layered-glass',
      'no-style-overrides',
      'require-icon-button-label',
      'strict-tokens',
    ])
      if (app.rules[`thestralui/${name}`] !== 'error') throw Error(name + ' is not on')
    for (const name of ['no-glass-in-list', 'no-nested-glass'])
      if (app.rules[`thestralui/${name}`] !== 'warn')
        throw Error(name + ' is not a warning')
    if (app.plugins.thestralui !== plugin)
      throw Error('preset does not register the plugin')
  })
})
