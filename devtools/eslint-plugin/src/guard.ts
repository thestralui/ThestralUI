import type { Rule } from 'eslint'

// App guard rules: keep product code on ThestralUI components and tokens.

const listOption = (extra: Record<string, unknown> = {}) => [
  {
    type: 'object',
    properties: {
      allow: { type: 'array', items: { type: 'string' } },
      ...extra,
    },
    additionalProperties: false,
  },
]

const allowed = (context: Rule.RuleContext) =>
  new Set((context.options[0] as { allow?: string[] } | undefined)?.allow ?? [])

// typescript-eslint adds importKind; plain ESTree types do not declare it
const typeOnly = (node: object) => (node as { importKind?: string }).importKind === 'type'

const inPackage = (source: string, pkg: string) =>
  source === pkg || source.startsWith(pkg + '/')

const isThestralUISource = (source: string) =>
  inPackage(source, 'thestralui') || source.startsWith('@thestralui/')

// React Native components that ThestralUI replaces. Lists, Platform and APIs stay usable.
const rawPrimitives = new Set([
  'ActivityIndicator',
  'Button',
  'Image',
  'ImageBackground',
  'KeyboardAvoidingView',
  'Modal',
  'Pressable',
  'SafeAreaView',
  'ScrollView',
  'Switch',
  'Text',
  'TextInput',
  'TouchableHighlight',
  'TouchableNativeFeedback',
  'TouchableOpacity',
  'TouchableWithoutFeedback',
  'View',
])

const foreignLibraries = [
  '@chakra-ui',
  '@emotion',
  '@gluestack-style',
  '@gluestack-ui',
  '@headlessui',
  '@mantine',
  '@material-ui',
  '@mui',
  '@radix-ui',
  '@rneui',
  '@shopify/restyle',
  '@ui-kitten',
  'antd',
  'native-base',
  'nativewind',
  'react-bootstrap',
  'react-native-elements',
  'react-native-paper',
  'react-native-ui-lib',
  'styled-components',
]

export const noForeignUi: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: 'build product UI from ThestralUI, not raw primitives or other kits',
    },
    schema: listOption({ packages: { type: 'array', items: { type: 'string' } } }),
    messages: {
      rawPrimitive: 'use the ThestralUI component instead of react-native {{name}}',
      foreignLibrary: 'use ThestralUI instead of the {{name}} UI library',
    },
  },
  create(context) {
    const allow = allowed(context)
    const extra =
      (context.options[0] as { packages?: string[] } | undefined)?.packages ?? []
    const banned = [...foreignLibraries, ...extra]
    return {
      ImportDeclaration(node) {
        if (typeOnly(node)) return
        const source = String(node.source.value)
        if (source === 'react-native' || source === 'react-native-web') {
          for (const spec of node.specifiers) {
            if (spec.type !== 'ImportSpecifier' || typeOnly(spec)) continue
            const name =
              spec.imported.type === 'Identifier'
                ? spec.imported.name
                : String(spec.imported.value)
            if (rawPrimitives.has(name) && !allow.has(name))
              context.report({ node: spec, messageId: 'rawPrimitive', data: { name } })
          }
          return
        }
        const pkg = banned.find((name) => inPackage(source, name))
        if (pkg && !allow.has(pkg))
          context.report({ node, messageId: 'foreignLibrary', data: { name: pkg } })
      },
    }
  },
}

export const noHostElements: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'render ThestralUI components instead of DOM or host elements' },
    schema: listOption(),
    messages: { hostElement: 'use a ThestralUI component instead of <{{name}}>' },
  },
  create(context) {
    const allow = allowed(context)
    return {
      JSXOpeningElement(node: any) {
        const name = node.name.type === 'JSXIdentifier' ? node.name.name : undefined
        if (name && /^[a-z]/.test(name) && !allow.has(name))
          context.report({ node, messageId: 'hostElement', data: { name } })
      },
    }
  },
}

const spacingProps = new Set([
  'gap',
  'columnGap',
  'rowGap',
  'm',
  'mx',
  'my',
  'mt',
  'mr',
  'mb',
  'ml',
  'p',
  'px',
  'py',
  'pt',
  'pr',
  'pb',
  'pl',
])
const isSpacing = (name: string) =>
  spacingProps.has(name) ||
  /^(margin|padding)(Top|Right|Bottom|Left|Horizontal|Vertical|Inline|Block)?$/.test(name)
const rawLength = /^-?\d+(\.\d+)?(px|rem|em)$/

export const noStyleOverrides: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'style ThestralUI components with tokens, not escape hatches' },
    schema: listOption(),
    messages: {
      escapeHatch: '{{name}} bypasses ThestralUI tokens; use style props or a variant',
      rawSpacing: 'use a space token for {{name}} instead of a raw length',
    },
  },
  create(context) {
    const allow = allowed(context)
    const components = new Set<string>()
    const namespaces = new Set<string>()
    const fromThestralUI = (name: any): boolean =>
      name.type === 'JSXIdentifier'
        ? components.has(name.name)
        : name.type === 'JSXMemberExpression'
          ? name.object.type === 'JSXIdentifier'
            ? namespaces.has(name.object.name) || components.has(name.object.name)
            : fromThestralUI(name.object)
          : false
    return {
      ImportDeclaration(node) {
        if (!isThestralUISource(String(node.source.value))) return
        for (const spec of node.specifiers)
          (spec.type === 'ImportNamespaceSpecifier' ? namespaces : components).add(
            spec.local.name
          )
      },
      JSXOpeningElement(node: any) {
        if (!fromThestralUI(node.name)) return
        for (const attr of node.attributes) {
          if (attr.type !== 'JSXAttribute' || attr.name.type !== 'JSXIdentifier') continue
          const name: string = attr.name.name
          if (allow.has(name)) continue
          if (name === 'style' || name === 'className') {
            context.report({ node: attr, messageId: 'escapeHatch', data: { name } })
            continue
          }
          if (!isSpacing(name) || !attr.value) continue
          const value =
            attr.value.type === 'JSXExpressionContainer'
              ? attr.value.expression
              : attr.value
          const raw =
            value.type === 'Literal' &&
            (typeof value.value === 'number' ||
              (typeof value.value === 'string' && rawLength.test(value.value)))
          if (raw) context.report({ node: attr, messageId: 'rawSpacing', data: { name } })
        }
      },
    }
  },
}

// Report only icon slots whose Button has no source for a name in this file.
export const requireIconButtonLabel: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'require an accessible name on icon-only Buttons' },
    schema: [],
    messages: { missingLabel: 'Give this icon-only Button an aria-label.' },
  },
  create(context) {
    return {
      JSXElement(node: any) {
        const { name, attributes } = node.openingElement
        const namespace = name.type === 'JSXMemberExpression'
        const local = namespace ? name.object : name
        if (
          local.type !== 'JSXIdentifier' ||
          (namespace && name.property.name !== 'Button')
        )
          return
        if (
          !attributes.some((attr: any) => ['icon', 'iconAfter'].includes(attr.name?.name))
        )
          return
        let scope = context.sourceCode.getScope(node)
        while (scope.upper && !scope.set.has(local.name)) scope = scope.upper
        const binding = scope.set.get(local.name)?.defs[0]
        if (
          binding?.type !== 'ImportBinding' ||
          !isThestralUISource(String(binding.parent.source.value)) ||
          !(namespace
            ? binding.node.type === 'ImportNamespaceSpecifier'
            : binding.node.type === 'ImportSpecifier' &&
              binding.node.imported.type === 'Identifier' &&
              binding.node.imported.name === 'Button')
        )
          return
        if (
          node.children.some((child: any) =>
            child.type === 'JSXText'
              ? child.value.trim()
              : child.type !== 'JSXExpressionContainer' ||
                child.expression.type !== 'JSXEmptyExpression'
          )
        )
          return
        for (const attr of attributes) {
          if (attr.type === 'JSXSpreadAttribute') return
          if (
            ![
              'aria-label',
              'aria-labelledby',
              'accessibilityLabel',
              'accessibilityLabelledBy',
              'id',
              'title',
              'render',
              'children',
            ].includes(attr.name.name)
          )
            continue
          const value =
            attr.value?.type === 'JSXExpressionContainer'
              ? attr.value.expression
              : attr.value
          if (value && (value.type !== 'Literal' || String(value.value ?? '').trim()))
            return
        }
        context.report({ node: node.openingElement, messageId: 'missingLabel' })
      },
    }
  },
}

export const strictTokens: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: {
      description: "require settings.allowedStyleValues: 'strict' in createThestralUI",
    },
    schema: [],
    messages: {
      notStrict: "set settings.allowedStyleValues to 'strict' so only tokens type-check",
    },
  },
  create(context) {
    const key = (prop: any) =>
      prop.type === 'Property' && !prop.computed
        ? prop.key.type === 'Identifier'
          ? prop.key.name
          : prop.key.value
        : undefined
    return {
      CallExpression(node) {
        const callee = node.callee
        const name =
          callee.type === 'Identifier'
            ? callee.name
            : callee.type === 'MemberExpression' && callee.property.type === 'Identifier'
              ? callee.property.name
              : undefined
        const arg = node.arguments[0]
        // a config built elsewhere cannot be judged here
        if (name !== 'createThestralUI' || arg?.type !== 'ObjectExpression') return
        const settings = arg.properties.find((p) => key(p) === 'settings') as any
        const value =
          settings?.value.type === 'ObjectExpression'
            ? settings.value.properties.find((p: any) => key(p) === 'allowedStyleValues')
            : undefined
        if (value?.value.type !== 'Literal' || value.value.value !== 'strict')
          context.report({ node, messageId: 'notStrict' })
      },
    }
  },
}

// Glass rules: each Glass is its own GPU blur or sample pass.

const glassSource = '@thestralui/glass'

// Tracks local names bound to Glass so only the real component is judged.
const glassTracker = () => {
  const glass = new Set<string>()
  const namespaces = new Set<string>()
  const isGlass = (name: any): boolean =>
    name.type === 'JSXIdentifier'
      ? glass.has(name.name)
      : // Glass.Group is a plain container, so only <NS.Glass> counts here
        name.type === 'JSXMemberExpression' &&
        name.object.type === 'JSXIdentifier' &&
        namespaces.has(name.object.name) &&
        name.property.name === 'Glass'
  return {
    ImportDeclaration(node: any) {
      if (node.source.value !== glassSource || typeOnly(node)) return
      for (const spec of node.specifiers) {
        if (spec.type === 'ImportNamespaceSpecifier') namespaces.add(spec.local.name)
        else if (
          spec.type === 'ImportSpecifier' &&
          !typeOnly(spec) &&
          (spec.imported.name ?? spec.imported.value) === 'Glass'
        )
          glass.add(spec.local.name)
      }
    },
    isGlassElement: (node: any) =>
      node?.type === 'JSXElement' && isGlass(node.openingElement.name),
  }
}

const isFunction = (node: any) =>
  node.type === 'ArrowFunctionExpression' || node.type === 'FunctionExpression'

const cellProps = new Set(['renderItem', 'renderSectionHeader', 'renderSectionFooter'])

// Climbs out of plain expressions to see whether a `.map` call sits in JSX.
const inJsx = (node: any): boolean => {
  for (let at = node.parent; at && !isFunction(at); at = at.parent)
    if (at.type === 'JSXExpressionContainer') return true
  return false
}

// shortcut: only inline callbacks are seen; a renderItem passed by name is not, add scope lookup if that misses real code.
const isCellCallback = (fn: any): boolean => {
  const parent = fn.parent
  if (parent.type === 'JSXExpressionContainer')
    return (
      parent.parent.type === 'JSXAttribute' &&
      parent.parent.name.type === 'JSXIdentifier' &&
      cellProps.has(parent.parent.name.name)
    )
  return (
    parent.type === 'CallExpression' &&
    parent.arguments[0] === fn &&
    parent.callee.type === 'MemberExpression' &&
    parent.callee.property.type === 'Identifier' &&
    (parent.callee.property.name === 'map' ||
      parent.callee.property.name === 'flatMap') &&
    inJsx(parent)
  )
}

export const noGlassInList: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: {
      description:
        'render one Glass behind a list instead of a Glass in every row or cell',
    },
    schema: [],
    messages: {
      glassInList:
        'a Glass in every list row costs one GPU pass per row; put one Glass behind the list or use Glass.Group',
    },
  },
  create(context) {
    const tracker = glassTracker()
    return {
      ImportDeclaration: tracker.ImportDeclaration,
      JSXElement(node: any) {
        if (!tracker.isGlassElement(node)) return
        for (let at = node.parent; at; at = at.parent)
          if (isFunction(at) && isCellCallback(at)) {
            context.report({ node, messageId: 'glassInList' })
            return
          }
      },
    }
  },
}

export const noNestedGlass: Rule.RuleModule = {
  meta: {
    type: 'suggestion',
    docs: { description: 'do not render a Glass inside another Glass' },
    schema: [],
    messages: {
      nestedGlass:
        'Liquid Glass cannot sample glass, so a nested Glass renders wrong and costs an extra pass',
    },
  },
  create(context) {
    const tracker = glassTracker()
    return {
      ImportDeclaration: tracker.ImportDeclaration,
      JSXElement(node: any) {
        if (!tracker.isGlassElement(node)) return
        for (let at = node.parent; at; at = at.parent)
          if (tracker.isGlassElement(at)) {
            context.report({ node, messageId: 'nestedGlass' })
            return
          }
      },
    }
  },
}
