# ThestralUI block checks

Run `cie run --tier block` locally. Require `cie prove <sha> --tier block`
to report proven for the exact revision. The engine bundles the core,
typescript and ui-library profiles selected in `cie.toml`. Reviewed checks
and their exceptions live under `ci/probes` and `ci/baselines`.

For an admitted change the operator runs the trusted base's
`ci/studio.sh <worker> <run> <head> <tree> <base>` in a107. Supply full Git
object IDs from the independently observed change. Keep all provider
credentials off the Studio. The measurement report alone grants no credit.

Stage a credential-free Git bundle named `reviewed.bundle` with the
reviewed worker. The worker verifies the commit, tree and base before
provisioning a private offline checkout. Launch via nohup outside a slot.
The single scheduler admits up to six isolated jobs through a107-slot.
Retain the run directory, including the raw block result and summary.

The 59 profile checks include the browser matrix and production hydration
specs. The Studio also runs the six additional checks in `studio.json`.
Review both sets and the independent Firefox interaction results. A missing
measurement is incomplete. The pending Android reference runs its offline
checks on PRs. It gives no evidence of physical device timing.

## Hosted signing

The trusted base's `[soak].signing` switch selects `hosted`. The protected
laptop supervisor must authenticate the evidence, replay the engine
decision and verify both workflow pins before requesting a signature.
Only the pinned App can request `repository_dispatch` type `cie-sign-v1`
on protected main. Its `client_payload` contains exactly these fields.

- `head` is the candidate commit SHA.
- `verdict` is the unsigned kernel Verdict as a canonical JSON **string**
  with `policy_revision` equal to the current main SHA.
- `recipient` is the supervisor's single-use public PEM encryption certificate.

The single isolated job checks the assignment and requests a GitHub OIDC
signature with the exact verdict's SHA-256 as audience. It uploads only
CMS ciphertext in `cie-verdict-<run_id>-1/cie-verdict.p7m`. It has no
checkout, status permission or App key.

The supervisor must authenticate the current run, attempt, job and
artifact, decrypt on the laptop, verify the issuer, audience, claims and
time against that assignment, and persist the verified signature and
receipt. Recheck the signed decision before calling the engine's
`scripts/soak/publish.py` library function `relay(event, pins, engine)`
under the publication lock. See `scripts/soak/PUBLISH.md` in thestral-ci
for the event, base, policy, workflow and readback bindings.

## Deployment requirements

This branch supplies the signing job. Use the cutover engine to verify
`cie provider generate --check`. Earlier engines generate a staging
classifier and must never overwrite the pinned signer. The generic hosted evidence path requires a separate
same-run hosted executor. It cannot accept Studio receipts directly.
Connect a reviewed supervisor with an authenticated evidence path and
verify one end-to-end App publication before requiring `cie/verdict`.
There is no standalone publication command. Changing the switch to
`hardened` requires registered host enrollment and admission first.
