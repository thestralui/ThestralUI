import { chromium, firefox, webkit, type FullConfig } from '@playwright/test'

const engines = { chromium, firefox, webkit }

export function browserMatrixProjects(): Record<string, keyof typeof engines> {
  return process.env.VISUAL_REGRESSION_CHROMIUM_ONLY === '1'
    ? { default: 'chromium' }
    : { default: 'chromium', firefox: 'firefox', 'behavior-webkit': 'webkit' }
}

// Fail before scheduling the roster when an engine or its host services are unavailable.
export default async function setup(config: FullConfig) {
  for (const [name, browserName] of Object.entries(browserMatrixProjects())) {
    const engine = engines[browserName]
    const project = config.projects.find((p) => p.name === name)
    if (!project || (project.use.browserName ?? 'chromium') !== engine.name()) {
      throw Error('Expected ' + name + ' to run ' + engine.name())
    }
    const browser = await engine.launch({
      ...project.use.launchOptions,
      channel: project.use.channel,
      headless: true,
    })
    try {
      await browser.newPage()
    } finally {
      await browser.close()
    }
  }
}
