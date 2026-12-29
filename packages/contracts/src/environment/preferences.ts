// Media, accessibility hooks and controls observe browser or native preferences.
export interface SystemPreferences {
  boldText: boolean
  buttonShapes: boolean
  reduceMotion: boolean
  reduceTransparency: boolean
  increaseContrast: boolean
  differentiateWithoutColor: boolean
  onOffLabels: boolean
  preferCrossFade: boolean
}

export type PreferenceUpdate = (values: Partial<SystemPreferences>) => void

export interface Preferences {
  observe(receive: PreferenceUpdate): () => void
  getColorScheme(): 'light' | 'dark' | null
  getDirection(): 'ltr' | 'rtl'
  getPixelRatio(): number
  getFontScale(): number
  isScreenReaderEnabled(): Promise<boolean>
}
