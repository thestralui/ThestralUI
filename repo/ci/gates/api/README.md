# Public API contracts

Run `bun run gates api-public-contracts-api` after building declarations. Each file in
`reports/` lists the public bindings and signatures of a packed workspace,
grouped by export subpath and condition. Entries pointing to the same
declaration file share its first signature listing. Regenerate these review
files with `bun ci/probes/api-public-contracts-api.gate.ts --write-reports`.

`release-declarations.tar.gz` in the [CLI migration fixtures](../../../../devtools/cli/tests/package-migration/release/) contains the historical declaration graph,
package manifests, licences, the package sources those declarations import and
public style/token inputs. `releases.json` pins the declaration archive, the
registry it came from and the SHA-256 of every original tarball. Run
`python3 ci/probes/api-public-contracts-release-snapshot.py` to reproduce the
archive from that registry and verify its digest. GitHub Packages needs a token
in `NODE_AUTH_TOKEN`. Use `--latest` after a stable release to advance the
reference, with `--registry=https://npm.pkg.github.com` for releases published
there. An optional JSON array of package names updates the package set when
re-pinning. The importer checks the registry's SHA-512 integrity before
extracting any declarations. A `skipPublish` package is never released, so it
needs no pin; its packed report is still reviewed. Right after a release the
checkout may carry the pinned versions; any API change then still needs a
version bump.

The compiler checks candidate values against their previous value contracts
and previous type inputs against their candidate types. A breaking change
requires a major version and a row in `migrations.json` with `package`,
`from`, `to`, the exact diagnostic in `change`, and a consumer migration
`note`. Public additions require a minor or major version. The release
preview runs the same declaration, subpath, CSS class, token and version
checks on the staged tarballs with their packed dependencies before
producing publish commands. Source-tree exceptions apply only to development.

For a new package with no historical release, record its exact initial version
in `migrations.json` on the release branch. Set `from` to JSON `null`, `change`
to `Initial release`, and include a consumer note. Review the packed declaration
report in the same change. The preview checks the report against the staged
tarball and rejects missing declarations, drift, and unplanned versions.
After publication, pin the registry release as usual. An initial release
record cannot override a pinned contract.

The [changes since 3.3.3](../../../../devtools/cli/tests/package-migration/release/changes-3.3.3.md) list the candidate versions,
additions and component or ref updates for consumers.
