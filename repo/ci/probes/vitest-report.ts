import { JsonReporter, type SerializedError, type TestModule } from 'vitest/node'

// Vitest's JSON format omits the attempt count, even for a pass after a retry.
export default class extends JsonReporter {
  async onTestRunEnd(
    modules: ReadonlyArray<TestModule>,
    unhandledErrors?: ReadonlyArray<SerializedError>
  ) {
    for (const module of modules) {
      for (const test of module.children.allTests()) {
        const diagnostic = test.diagnostic()
        if (diagnostic) Object.assign(test.meta(), { retryCount: diagnostic.retryCount })
        else if (
          'typecheck' in module.meta() &&
          /\.test-d\.[mc]?[jt]sx?$/.test(module.moduleId)
        )
          // Type-only cases come from a single compiler pass and have no timing diagnostic.
          Object.assign(test.meta(), { retryCount: 0 })
        if (test.options.fails) Object.assign(test.meta(), { expectedFailure: true })
      }
    }
    await super.onTestRunEnd(modules)
    // The JSON report only records errors attached to a test or suite.
    if (unhandledErrors?.length) this.ctx.logger.printUnhandledErrors(unhandledErrors)
  }
}
