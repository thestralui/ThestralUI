import type { Rule } from 'eslint'

const paint =
  /^(?:background|experimental_background|border(?!.*(?:Radius|Curve)$)|shadow|outline|boxShadow|elevation|filter|pressStyle|overlayColor|bg$|bc$|bw$|bs$|b[blort][cws]$|shac$|shar$|shof$|shop$|bxsh$|ol$)/
const materials = new Set(['Glass', 'GlassView', 'GlassButton', 'NativeGlassButton'])
const materialSource =
  /^(?:thestralui(?:\/.*)?|@thestralui\/(?:glass|ui|thestralui)(?:\/.*)?|expo-glass-effect)$|(?:^|\/)glass(?:\.native|\.ios)?$/i

// ESLint, typescript-eslint and Oxlint expose the same ESTree JSX and lexical bindings.
type Node = any
type Props = Map<string, Node>
type Definition = (node: Node) => Node

function properties(
  node: Node,
  definition: Definition,
  out: Props,
  seen = new Set<Node>()
) {
  if (!node || seen.has(node)) return
  seen.add(node)
  const add = (value: Node) => properties(value, definition, out, seen)
  switch (node.type) {
    case 'Identifier':
      add(definition(node)?.node.init)
      break
    case 'TSAsExpression':
    case 'TSSatisfiesExpression':
    case 'JSXExpressionContainer':
      add(node.expression)
      break
    case 'ArrayExpression':
      node.elements.forEach(add)
      break
    case 'ConditionalExpression':
      add(node.consequent)
      add(node.alternate)
      break
    case 'LogicalExpression':
      add(node.right)
      break
    case 'MemberExpression': {
      const key = node.property.name ?? node.property.value
      if (/^absoluteFill(?:Object)?$/.test(key)) out.set('absoluteFill', node)
      const init = definition(node.object)?.node.init
      const table = init?.callee?.property?.name === 'create' ? init.arguments[0] : init
      add(
        table?.properties?.find((p: Node) => (p.key?.name ?? p.key?.value) === key)?.value
      )
      break
    }
    case 'ObjectExpression':
    case 'JSXOpeningElement':
      for (const prop of node.properties ?? node.attributes) {
        if (prop.type === 'SpreadElement' || prop.type === 'JSXSpreadAttribute') {
          add(prop.argument)
          continue
        }
        const key = prop.name?.name ?? prop.key?.name ?? prop.key?.value
        const value =
          prop.value?.type === 'JSXExpressionContainer'
            ? prop.value.expression
            : prop.value
        if (key === 'style') add(value)
        else if (key) out.set(key, value ?? prop)
      }
  }
}

const isAbsolute = (props: Props) =>
  props.has('absoluteFill') ||
  (props.get('position') ?? props.get('pos'))?.value === 'absolute'
const fillsFrame = (props: Props) =>
  props.has('absoluteFill') ||
  props.has('inset') ||
  [
    ['left', 'l'],
    ['top', 't'],
    ['right', 'r'],
    ['bottom', 'b'],
  ].every((keys) => keys.some((key) => props.has(key)))
const decorations = (props: Props) =>
  [...props]
    .filter(
      ([key, value]) =>
        paint.test(key) ||
        (typeof value?.value === 'string' && /(?:^|\s)press:/.test(value.value))
    )
    .map(([key]) => key)
const rendered = (child: Node) =>
  child.type === 'JSXText'
    ? !!child.value.trim()
    : child.type !== 'JSXExpressionContainer' ||
      child.expression.type !== 'JSXEmptyExpression'
const hasContent = (element: Node, props: Props) =>
  props.has('children') || element.children.some(rendered)

// Empty layout nodes may size a backdrop but do not supply its visible content.
// Text, an image or an application component can own the material's appearance.
function ownsContent(child: Node): boolean {
  if (child.type === 'JSXFragment') return child.children.some(ownsContent)
  if (child.type === 'JSXExpressionContainer') {
    const value = child.expression
    if (value.type === 'JSXEmptyExpression') return false
    if (value.type === 'Literal')
      return value.value != null && typeof value.value !== 'boolean' && value.value !== ''
    return ownsContent(value)
  }
  if (
    child.type === 'JSXElement' &&
    ['View', 'Stack', 'XStack', 'YStack'].includes(child.openingElement.name.name)
  ) {
    return (
      child.openingElement.attributes.some(
        (attr: Node) => attr.name?.name === 'children'
      ) || child.children.some(ownsContent)
    )
  }
  return rendered(child)
}

function returnedGlass(
  node: Node,
  definition: Definition,
  seen: Set<Node>
): string | undefined {
  if (!node) return
  if (node.type === 'JSXElement') return kind(node.openingElement.name, definition, seen)
  if (node.type === 'BlockStatement') {
    for (const statement of node.body) {
      if (statement.type !== 'ReturnStatement') continue
      const tag = returnedGlass(statement.argument, definition, seen)
      if (tag) return tag
    }
  }
  if (node.type === 'ConditionalExpression')
    return (
      returnedGlass(node.consequent, definition, seen) ??
      returnedGlass(node.alternate, definition, seen)
    )
}

function kind(
  name: Node,
  definition: Definition,
  seen = new Set<Node>()
): string | undefined {
  if (!name || seen.has(name)) return
  seen.add(name)
  const binding = definition(name.object ?? name)
  if (!binding) return
  if (
    binding.type === 'ImportBinding' &&
    materialSource.test(binding.parent.source.value)
  ) {
    const imported = name.property?.name ?? binding.node.imported?.name
    if (materials.has(imported)) return imported
  }
  const declaration = binding.node
  if (declaration.type === 'FunctionDeclaration')
    return returnedGlass(declaration.body, definition, seen)
  if (declaration.type !== 'VariableDeclarator') return
  // Optional native modules expose host components through a destructured loader.
  if (
    declaration.id.type === 'ObjectPattern' &&
    declaration.init?.callee?.name === 'loadGlassModules'
  ) {
    const exported = declaration.id.properties.find(
      (p: Node) => p.value?.name === name.name
    )?.key?.name
    if (exported === 'NativeButton') return 'GlassButton'
    if (materials.has(exported)) return exported
  }
  const init = declaration.init
  if (init?.type === 'ArrowFunctionExpression')
    return returnedGlass(init.body, definition, seen)
  if (init?.type === 'Identifier') return kind(init, definition, seen)
  if (init?.type === 'LogicalExpression' && init.operator === '&&')
    return kind(init.left, definition, seen) ?? kind(init.right, definition, seen)
  if (init?.type === 'CallExpression' && init.callee.name === 'styled')
    return kind(init.arguments[0], definition, seen)
}

function parentElement(node: Node, includeFragments = false): Node {
  for (let at = node.parent; at; at = at.parent) {
    if (at.type === 'JSXElement' || (includeFragments && at.type === 'JSXFragment'))
      return at
    if (at.type === 'JSXAttribute') break
    if (
      at.type.includes('Function') &&
      !['map', 'flatMap'].includes(at.parent?.callee?.property?.name)
    )
      break
  }
}

export const noLayeredGlass: Rule.RuleModule = {
  meta: {
    type: 'problem',
    docs: { description: 'keep Liquid Glass visuals and content on one system surface' },
    schema: [
      {
        type: 'object',
        properties: { checkLayers: { type: 'boolean' } },
        additionalProperties: false,
      },
    ],
    messages: {
      backdrop:
        'Place the content inside Glass. An empty, absolutely positioned glass surface creates a separate backdrop.',
      frame:
        'Move {{property}} off the glass frame. Supply the material colour through its native tint.',
      paint:
        'Glass draws the material. Remove the {{property}} decoration from the glass surface.',
      layer:
        'The {{property}} layer paints over glass. Pass tint to Glass and place content inside the system surface.',
      action:
        'Put the visible action inside the native glass control and attach its action there.',
    },
  },
  create(context) {
    const checkLayers = (context.options[0] as { checkLayers?: boolean } | undefined)
      ?.checkLayers
    const definition: Definition = (node) => {
      if (!node?.name) return
      let scope = context.sourceCode.getScope(node)
      while (scope.upper && !scope.set.has(node.name)) scope = scope.upper
      return scope.set.get(node.name)?.defs[0]
    }
    const styles = (element: Node) => {
      const out: Props = new Map()
      const init = definition(element.openingElement.name)?.node.init
      if (init?.callee?.name === 'styled') properties(init.arguments[1], definition, out)
      properties(element.openingElement, definition, out)
      return out
    }
    return {
      JSXElement(node: Node) {
        const tag = kind(node.openingElement.name, definition)
        if (!tag) return
        const props = styles(node)
        const button = tag.endsWith('Button')
        const flag = props.get('interactive') ?? props.get('isInteractive')
        const interactive = button || (flag && flag.value !== false)
        const content = button || hasContent(node, props)
        const parent = parentElement(node)
        const frame = parent ? styles(parent) : new Map()
        const report = (target: Node, messageId: string, property = '') =>
          context.report({ node: target.openingElement, messageId, data: { property } })

        const relatives = parentElement(node, true)
        const siblings = relatives?.children.filter(rendered).length > 1
        if (!button && (isAbsolute(props) || isAbsolute(frame))) {
          const ownsLabel = props.has('children') || node.children.some(ownsContent)
          if (!ownsLabel || (siblings && fillsFrame(props))) report(node, 'backdrop')
        }
        for (const key of decorations(frame)) {
          if (
            (checkLayers && (interactive || !siblings)) ||
            (interactive && /^(?:b|background)/.test(key))
          )
            report(parent, 'frame', key)
        }
        if (!checkLayers) return
        for (const key of decorations(props)) report(node, 'paint', key)
        if (
          !content &&
          parent &&
          (interactive || frame.has('onPress') || frame.has('onPressIn')) &&
          !isAbsolute(props) &&
          parent.children.some(
            (child: Node) => child !== node && child.type !== 'JSXText'
          )
        )
          report(node, 'action')

        const projections = new Set<Node>()
        type Placement = 'content' | 'sibling' | 'overlay'
        function checkLayer(child: Node, placement: Placement, coversContent: boolean) {
          if (child.type === 'JSXExpressionContainer')
            return checkLayer(child.expression, placement, coversContent)
          if (child.type === 'LogicalExpression')
            return checkLayer(child.right, placement, coversContent)
          if (child.type === 'ConditionalExpression') {
            checkLayer(child.consequent, placement, coversContent)
            return checkLayer(child.alternate, placement, coversContent)
          }
          if (child.type === 'Identifier') {
            if (projections.has(child)) return
            projections.add(child)
            const init = definition(child)?.node.init
            if (init?.type === 'JSXElement' || init?.type === 'JSXFragment')
              checkLayer(init, placement, coversContent)
            return
          }
          if (child.type === 'JSXFragment')
            return checkChildren(child, placement, coversContent)
          if (child.type !== 'JSXElement' || child === node) return
          const childProps = styles(child)
          const overlay = placement === 'overlay' || isAbsolute(childProps)
          if (
            overlay ||
            (placement === 'content' &&
              (coversContent ||
                !hasContent(child, childProps) ||
                childProps.get('pointerEvents')?.value === 'none'))
          ) {
            for (const key of decorations(childProps)) report(child, 'layer', key)
            if (overlay) {
              for (const key of ['fill', 'stroke', 'tintColor']) {
                if (childProps.has(key)) report(child, 'layer', key)
              }
            }
            if (
              overlay &&
              (child.openingElement.name.name === 'Pressable' ||
                childProps.has('onPressIn'))
            )
              report(child, 'action')
          }
          if (overlay || placement === 'content')
            checkChildren(child, overlay ? 'overlay' : 'content', coversContent)
        }

        function checkChildren(
          element: Node,
          placement: Placement,
          coversContent: boolean
        ) {
          const children = element.children.filter(rendered)
          for (const child of children)
            checkLayer(child, placement, coversContent && children.length === 1)
        }
        checkChildren(node, 'content', true)
        if (relatives) checkChildren(relatives, 'sibling', false)
      },
    }
  },
}
