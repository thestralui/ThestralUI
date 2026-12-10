import type { Rule } from 'eslint'
import { noLayeredGlass } from './noLayeredGlass'
import {
  extractStyleSitesFromEstree,
  type EstreeStyleSite,
} from '@thestralui/language-service/extract-estree'
import {
  canonicalizeStyleValue,
  createCandidatePropertyVocabulary,
  createModifierRegistry,
  createStylePropSet,
  diagnoseStyleValueProgram,
  type GrammarConfigView,
} from '@thestralui/style-grammar/tooling'
import {
  noForeignUi,
  noGlassInList,
  noHostElements,
  noNestedGlass,
  noStyleOverrides,
  requireIconButtonLabel,
  strictTokens,
} from './guard'

type RuleOption = {
  config: GrammarConfigView
  strictPayloads?: boolean
}

export const validFlatValues: Rule.RuleModule = {
  meta: {
    type: 'problem',
    fixable: 'code',
    docs: {
      description:
        'validate static ThestralUI flat values with @thestralui/style-grammar',
    },
    schema: [
      {
        type: 'object',
        properties: {
          config: {
            type: 'object',
          },
          strictPayloads: {
            type: 'boolean',
          },
        },
        required: ['config'],
        additionalProperties: false,
      },
    ],
    messages: {
      invalidFlatValue: '{{message}}',
      nonCanonicalFlatValue: 'use the canonical flat value "{{canonical}}"',
    },
  },

  create(context) {
    const option = context.options[0] as RuleOption | undefined
    const config = option?.config || {}
    const strictPayloads = option?.strictPayloads ?? false
    const registry = createModifierRegistry(config).registry
    const candidates = createCandidatePropertyVocabulary(config)
    const styleProps = createStylePropSet(config)
    const sourceCode = context.sourceCode

    const report = (site: EstreeStyleSite): void => {
      const node = site.node as Rule.Node
      const diagnostics = diagnoseStyleValueProgram(site.property, site.value, {
        config,
        registry,
        candidates,
        strictPayloads,
      })
      for (const diagnostic of diagnostics) {
        context.report({
          node,
          // the engine reports value-relative spans; surface them exactly
          loc: {
            start: sourceCode.getLocFromIndex(site.start + diagnostic.start),
            end: sourceCode.getLocFromIndex(site.start + diagnostic.end),
          },
          messageId: 'invalidFlatValue',
          data: { message: diagnostic.message },
        })
      }
      if (diagnostics.length > 0) return

      const formatted = canonicalizeStyleValue(site.value, registry)
      if (!formatted.ok || formatted.value === site.value) return
      const canonical = formatted.value
      context.report({
        node,
        messageId: 'nonCanonicalFlatValue',
        data: { canonical },
        fix(fixer) {
          return fixer.replaceText(node, JSON.stringify(canonical))
        },
      })
    }

    return {
      'Program:exit'(program) {
        const sites = extractStyleSitesFromEstree(program, {
          isStyleProp: (name) => styleProps.has(name),
        })
        for (const site of sites) report(site)
      },
    }
  },
}

export interface ThestralUIEslintRules {
  'valid-flat-values': Rule.RuleModule
}

/** The app guard rules that `configs.app` turns on. */
export interface ThestralUIGuardRules {
  'no-foreign-ui': Rule.RuleModule
  'no-glass-in-list': Rule.RuleModule
  'no-layered-glass': Rule.RuleModule
  'no-host-elements': Rule.RuleModule
  'no-nested-glass': Rule.RuleModule
  'no-style-overrides': Rule.RuleModule
  'require-icon-button-label': Rule.RuleModule
  'strict-tokens': Rule.RuleModule
}

export interface ThestralUIEslintPlugin {
  meta: {
    name: string
  }
  rules: ThestralUIEslintRules
}

export const rules: ThestralUIEslintRules & ThestralUIGuardRules = {
  'valid-flat-values': validFlatValues,
  'no-foreign-ui': noForeignUi,
  'no-glass-in-list': noGlassInList,
  'no-layered-glass': noLayeredGlass,
  'no-host-elements': noHostElements,
  'no-nested-glass': noNestedGlass,
  'no-style-overrides': noStyleOverrides,
  'require-icon-button-label': requireIconButtonLabel,
  'strict-tokens': strictTokens,
}

const plugin: ThestralUIEslintPlugin = {
  meta: {
    name: '@thestralui/eslint-plugin',
  },
  rules,
}

export interface ThestralUIEslintConfig {
  name: string
  plugins: { thestralui: ThestralUIEslintPlugin }
  rules: Record<string, 'error' | 'warn'>
}

/** Flat-config presets. `app` keeps product code on ThestralUI components and tokens. */
export const configs: { app: ThestralUIEslintConfig } = {
  app: {
    name: 'thestralui/app',
    plugins: { thestralui: plugin },
    rules: {
      'thestralui/no-foreign-ui': 'error',
      'thestralui/no-host-elements': 'error',
      'thestralui/no-layered-glass': 'error',
      'thestralui/no-style-overrides': 'error',
      'thestralui/require-icon-button-label': 'error',
      'thestralui/strict-tokens': 'error',
      'thestralui/no-glass-in-list': 'warn',
      'thestralui/no-nested-glass': 'warn',
    },
  },
}

export default plugin
