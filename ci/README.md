# CI engine soak

The Studio gate rounds remain authoritative. Keep all 34 legacy GitHub
workflows disabled and all CI engine checks optional. The soak never gates
a merge. The trusted base selects the bundled `core`, `typescript` and
`ui-library` profiles by ID.

## Signing

The single switch in `ci/policy.toml` is

```toml
[soak]
signing = "hosted"
```

Hosted mode requires GitHub OIDC proof from the isolated `sign` job in
`.github/workflows/cie-block.yml`. This is the only job with the OIDC
exception. Only the pinned App may publish a verified verdict. Record the
mode for every event, result and comparison. Changing mode restarts the
200-change window.

Change just `signing` to `"hardened"` on the trusted base to require a
registered signing service and pre-dispatch admission for both pipelines.
Hosted proofs are then ineligible. Without verified host enrollment,
provider identities, hardware-backed approval and dispatch receipts the
comparison stays incomplete. Tasks 5.2, 5.3 and legacy dispatch admission
under Task 6.8 are deferred in hosted mode. This switch cannot provision
hosts, reconfigure the reference pipeline or make checks required.

## Execution and comparison

- PR and merge-group events start one short hosted classifier. It reads
  paths without checking out the proposed change. Its result is a hint.
  Sensitive changes require approval bound to the exact head.
- Heavy engine work belongs in isolated, capacity-limited Studio jobs.
  Never run public contributions directly on a shared machine or share
  the reference pipeline's files, caches or credentials. Work requiring
  an unavailable authorized executor stays incomplete.
- A separate dispatch on protected `main` identifies a reviewed handoff
  by SHA-256. The short hosted `shard` must verify the exact plan and
  reproduce the claimed result from authenticated observations. Only
  then may the separate `sign` job request digest-bound OIDC proof.
  Neither job builds the project. The launcher must independently verify
  the request and trusted signing mode. An input digest cannot authorize
  signing. No scheduled runs or legacy workflow triggers are needed.
- Match each signed kernel verdict and App readback against the Studio
  gate roster, first attempts, commit and tree for that provider event.
  An exit file alone cannot establish that match. A missing or ambiguous
  pair stays pending and resets the streak at expiry.

The draft has no reviewed launcher pin. Signing stays disabled until the
trusted base pins the SHA-256 of the approved launcher source in the
top-level `soak_launcher_sha256` field and regenerates the workflow and
both trusted step digests. The launcher source alone cannot enable signing.
The sole hosted verifier runs Linux. Native macOS work stays incomplete
until a matching executor is available.

Keep the setup in draft until the trusted launcher, Studio evidence,
historical comparisons and capacity have been qualified. The setup PR,
historical runs and synthetic tests never count. Landing is not enforced
by this soak.
