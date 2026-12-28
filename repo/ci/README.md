# ThestralUI block checks

Install the reviewed engine on the supervisor laptop and add it to this shell's path.

```sh
cargo install --locked --path "$HOME/Documents/ci_engine-wt/cutover/crates/cie-cli" --root "$HOME/.local/cie" --bin cie --force && export PATH="$HOME/.local/cie/bin:$PATH"
```

From the checkout root, run `cie run --tier block` for feedback on committed
HEAD. While Studio results are pending or HEAD exists only locally, this
previews subject formatting and conflict markers. A clean preview exits
2 until the supervisor has verified the full 65-check report.
Use `cie prove "$(git rev-parse HEAD)" --tier block` for the exact commit.
Only `"proven": true` with exit code 0 means the signed checks passed.
A verified failure exits 1. Missing or incomplete proof exits 2.
A passing proof requires a successful supervisor poll within the last
three minutes and the same published head, main revision and App status.
An unsigned report can help diagnose failures and grants no merge credit.

## Automatic runs

The laptop supervisor polls open PRs and main every 60 seconds. It sends
the exact commit, Git tree and trusted base to a private Studio checkout.
The Studio receives no GitHub credentials. The scheduler runs up to six
jobs through a107-slot. Use `~/Documents/ci_engine-work/cutover/pipeline.sh status`
on the laptop to inspect progress.

While the laptop sleeps, checks pause. On wake, the supervisor processes missed heads oldest first.

The core, typescript and ui-library profiles in `cie.toml` cover 59 checks,
including browser accessibility and production hydration. `studio.json`
adds six checks. Reviewed instruments and exceptions live in `repo/ci/probes`
and `repo/ci/baselines`. The [native timing gate](probes/README.md#native-timing) compares exact
Android counters on PRs. The nightly command enforces calibrated timing limits.

## Hosted signing

The trusted base selects `hosted` in `[soak].signing`. After validating the
Studio evidence and workflow pins, the laptop App dispatches `cie-sign-v1`
on protected main. Its payload contains the commit SHA, canonical unsigned
verdict and a single-use public encryption certificate.

The signing job requests a GitHub OIDC token bound to the verdict's SHA-256
digest. It uploads encrypted ciphertext only. It has no checkout, status
permission or App key. The laptop authenticates the run, job and artifact,
decrypts the receipt and verifies the signature, audience, claims and time.
The App publishes `cie/verdict` on the tested SHA. The supervisor confirms
the status with an independent readback and keeps the proof outside the
checkout. `cie prove` rechecks that private proof against the Git tree.

Use `cie provider generate --check` with the cutover engine to verify the
pinned signer. Changing the switch to `hardened` requires host enrollment
and admission first.

A signed verdict applies only to the exact commit checked.
