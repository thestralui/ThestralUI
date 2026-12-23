# Packed web consumers

Run the four production builds, typechecks and browser interaction checks with
`bun run gates:pkg-integrity`. Each app installs its locked framework and React versions
alongside candidate ThestralUI tarballs in a temporary directory.

The minimum pair combines the library's React 19 floor with Next 15.0.4, the
first stable Next release whose peers accept React 19.0.0. This fixture pins
TypeScript 5.9.3 for the compiler API that Next 15 loads. Vite starts at the
plugin's declared 8.0.3 floor. The maximum pins capture stable releases as of
2026-12-01 and should move together with their external npm lockfiles.

The default browser is headless Chromium. On a host with the corresponding
Playwright browsers installed, run `PKG_INTEGRITY_BROWSER=webkit bun run gates:pkg-integrity` or
`PKG_INTEGRITY_BROWSER=firefox bun run gates:pkg-integrity` to exercise the same screens.
