# Security Policy

Thanks for helping keep ThestralUI and its users safe.

## Supported versions

Security fixes target the latest published major. Please check whether the
issue reproduces on the latest release and include the affected versions.

## Reporting a vulnerability

**Please do not open a public issue for security problems.**

Use the [private vulnerability reporting form for ThestralUI](https://github.com/thestralui/ThestralUI/security/advisories/new).
Include the affected versions, a description, and a proof of concept if you have one.

If the form is unavailable, ask a project maintainer for a private reporting channel.
Keep vulnerability details private until you have that channel.

We aim to acknowledge reports within 3 business days and to ship a fix or
mitigation for confirmed high/critical issues as quickly as we reasonably can.
We're happy to credit you in the advisory unless you'd prefer to stay anonymous.

## Scope

In scope:

- The published ThestralUI packages, including the `@thestralui/*` scope.
- The [static documentation site](./apps/docs-site/).
- This repository's CI/CD and release/publish pipeline.

Out of scope:

- Vulnerabilities in third-party dependencies that are already publicly known
  (please report those upstream).
- Findings that require a compromised developer machine, social engineering, or
  physical access.
- Volumetric or denial-of-service testing against the documentation site.

## Handling secrets

If you believe a credential has been committed to this repo (current tree or
history), treat it as compromised. Report it privately as above and **do not**
post the value publicly. Maintainers should rotate the credential at its source
before considering any history changes.
