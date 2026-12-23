# CI engine soak

The existing CI remains authoritative. Keep every generated check optional.
The policy in this directory selects the bundled `core`, `typescript` and
`ui-library` profiles by ID. Only the reviewed base revision controls a run.

## Signing

The single switch in `ci/policy.toml` is

```toml
[soak]
signing = "hosted"
```

The owner selected hosted signing on 2026-12-23. GitHub-hosted runners
execute isolated work. A separate signing job uses GitHub OIDC for the
exact evidence and verdict digests. No registered host is needed. Only
the pinned App may publish a verified result. The signing mode is part of
each comparison and a mode change restarts the 200-change window.

Change just `signing` to `"hardened"` on the trusted base to require a
registered signing service and both pipelines' pre-dispatch admission.
Hosted-only proofs are rejected, including older evidence. Without verified
host enrollment, provider identities, hardware-backed approval and dispatch
receipts the comparison stays incomplete. These controls are deferred in
hosted mode under Tasks 5.2, 5.3 and 6.8 for legacy dispatch. The switch
cannot grant privileges, reconfigure legacy workflows or make checks
required. Public contributions must stay on hosted execution. Until a
separate approved handoff to a registered signer exists, hardened mode
leaves those contributions incomplete.

## Activation

The staged `cie-soak.yml` is a read-only classifier. It reads metadata,
never checks out the proposed change and cannot sign. Its job result and
manual runs earn no credit. The block workflow needs separate review of
the isolated signer's OIDC permission under the existing hardening gate.
Keep this setup in draft until that review and the comparison prerequisites
are complete.

The generated block workflow replaces the preflight classifier. A request
for `gate-suite` wakes it on the default branch. Its trusted launcher must
independently verify the event, base, head, execution handoff and signing
mode. The legacy result never grants signing authority. Count only real,
distinct PRs with complete comparisons, confirmed signed publications and
a reconciled provider history. Landing is not enforced by the soak.
