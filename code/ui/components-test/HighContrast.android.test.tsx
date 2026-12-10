import { test } from 'vitest'
import { checkContrast, checkThemeContrast } from './highContrastFixture'

test('high contrast text strengthens Android Glass while the initial setting is in flight', () =>
  checkContrast('BlurView', 'highTextContrastChanged'))

test('initial contrast selects authored hairlines, text and nested disabled colours', () =>
  checkThemeContrast('highTextContrastChanged'))
