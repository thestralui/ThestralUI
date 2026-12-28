export async function ensureNpmAuthentication({
  env,
  interactive,
  check,
  login,
}: {
  env: NodeJS.ProcessEnv
  interactive: boolean
  check: () => Promise<unknown>
  login: () => Promise<unknown>
}) {
  if ((env.GITHUB_ACTIONS === 'true' || env.CI === 'true') && !env.NODE_AUTH_TOKEN) {
    throw new Error(
      'Package publishing in CI requires NODE_AUTH_TOKEN with packages:write'
    )
  }

  try {
    await check()
    return
  } catch (error) {
    if (!interactive) {
      throw new Error(
        'Package registry authentication failed. Check NODE_AUTH_TOKEN and package access.',
        { cause: error }
      )
    }
  }

  console.info('\nLog in to the package registry with a token that can write packages.')
  try {
    await login()
  } catch {
    // The authentication check below provides the definitive error.
  }

  try {
    await check()
  } catch (err) {
    throw new Error(
      `npm is still not authenticated after login. Check package write access and rerun the release.\n\n${err}`,
      { cause: err }
    )
  }
}
