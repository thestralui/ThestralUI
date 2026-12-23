# Public API contracts

Run `bun run gates api-public-contracts-api` after building declarations. Each file in
`reports/` lists the public bindings and signatures of a packed workspace,
grouped by export subpath and condition. Entries pointing to the same
declaration file share its first signature listing. Regenerate these review
files with `bun scripts/gates/api-public-contracts-api.gate.ts --write-reports`.

`release-declarations.tar.gz` contains the historical declaration graph,
package manifests, licences and public style/token inputs. `releases.json`
pins the declaration archive and the SHA-256 of every original npm tarball.
Run `python3 scripts/gates/api-public-contracts-release-snapshot.py` to reproduce the archive
from npm and verify its digest. Use `--latest` after a stable release to
advance the reference. An optional JSON array of package names updates the
package set when re-pinning. The importer checks the registry's SHA-512
integrity before extracting any declarations.

The compiler checks candidate values against their previous value contracts
and previous type inputs against their candidate types. A breaking change
requires a major version and a row in `migrations.json` with `package`,
`from`, `to`, the exact diagnostic in `change`, and a consumer migration
`note`. Public additions require a minor or major version. The release
preview runs the same declaration, subpath, CSS class, token and version
checks on the staged tarballs with their packed dependencies before
producing publish commands. Source-tree exceptions apply only to development.

The [changes since 3.3.3](./changes-3.3.3.md) list the candidate versions,
additions and component or ref updates for consumers.
