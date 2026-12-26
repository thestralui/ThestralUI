type RegistryFetch = (input: URL, init: RequestInit) => Promise<Response>

const githubRegistry = 'https://npm.pkg.github.com'

export function releaseRegistry(value = process.env.THESTRALUI_RELEASE_REGISTRY) {
  const url = new URL(value ?? githubRegistry)
  const loopback = ['127.0.0.1', '[::1]', 'localhost'].includes(url.hostname)
  if (
    (url.origin !== githubRegistry &&
      !(loopback && ['http:', 'https:'].includes(url.protocol))) ||
    url.pathname !== '/' ||
    url.username ||
    url.password ||
    url.search ||
    url.hash
  ) {
    throw new Error('Release registry must be GitHub Packages or a loopback registry')
  }
  return url.origin
}

export function publishedPackageName(name: string): string {
  if (/^@thestralui\/[a-z0-9][a-z0-9._-]*$/.test(name)) return name
  if (/^[a-z0-9][a-z0-9._-]*$/.test(name)) return `@thestralui/${name}`
  throw new Error(`Invalid ThestralUI release package name: ${name}`)
}

export function releaseNpmEnvironment(
  env: NodeJS.ProcessEnv = process.env
): NodeJS.ProcessEnv {
  const registry = releaseRegistry(env.THESTRALUI_RELEASE_REGISTRY)
  return {
    ...env,
    'npm_config_@thestralui:registry': registry,
    ...(env.NODE_AUTH_TOKEN && {
      [`npm_config_//${new URL(registry).host}/:_authToken`]: env.NODE_AUTH_TOKEN,
    }),
  }
}

export function createNpmRegistryClient(
  registry: string,
  registryFetch: RegistryFetch = fetch
) {
  const registryUrl = registry.endsWith('/') ? registry : `${registry}/`
  const distTagsByPackage = new Map<string, Promise<Record<string, string> | null>>()

  const request = async (pathname: string) => {
    const response = await registryFetch(new URL(pathname, registryUrl), {
      cache: 'no-store',
      headers: {
        accept: 'application/json',
        'cache-control': 'no-cache',
      },
    })

    if (response.status === 404) {
      return null
    }

    if (!response.ok) {
      const body = (await response.text()).slice(0, 500)
      throw new Error(
        `npm registry request failed (${response.status} ${response.statusText}): ${body}`
      )
    }

    return response
  }

  return {
    async hasVersion(name: string, version: string) {
      const response = await request(
        `${encodeURIComponent(name)}/${encodeURIComponent(version)}`
      )
      if (!response) {
        return false
      }

      const manifest = (await response.json()) as { version?: string }
      return manifest.version === version
    },

    async getDistTag(name: string, tag: string) {
      let tagsRequest = distTagsByPackage.get(name)
      if (!tagsRequest) {
        tagsRequest = request(`-/package/${encodeURIComponent(name)}/dist-tags`).then(
          async (response) =>
            response ? ((await response.json()) as Record<string, string>) : null
        )
        distTagsByPackage.set(name, tagsRequest)
      }

      return (await tagsRequest)?.[tag] || null
    },
  }
}
