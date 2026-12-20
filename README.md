# version-release

[Custom action](https://docs.github.com/en/actions/creating-actions/about-custom-actions) to create a GitHub Release from a `VERSION` file.

The action reads the version from the `VERSION` file in the repository root, trimming leading and trailing whitespace, and fails if the file does not exist or is empty. The tag is the version prefixed with `v`, so version `0.1.0` becomes tag `v0.1.0`. When the version in the file changes, it creates a GitHub Release with [automatically generated release notes](https://docs.github.com/en/repositories/releasing-projects-on-github/automatically-generated-release-notes). If a release for that version already exists, it does nothing.

## Usage

Create a workflow file as follows:

```yaml
# .github/workflows/release.yml
name: release

on:
  push:
    branches:
      - main
    paths:
      - VERSION

jobs:
  release:
    runs-on: ubuntu-latest
    permissions:
      contents: write
    steps:
      - uses: actions/checkout@v7
      - uses: r7kamura/version-release@v0
```

### Running later steps only for a new release

```yaml
- uses: r7kamura/version-release@v0
  id: release
- if: steps.release.outputs.released == 'true'
  run: echo "Released ${{ steps.release.outputs.tag }}"
```

## Inputs

- `github-token`
  - GitHub access token.
  - Default: `github.token`

## Outputs

- `release-url`: The URL of the GitHub Release for the tag, whether it was just created or already existed.
- `released`: `true` if a new GitHub Release was created, `false` if a release for the tag already existed.
- `tag`: The release tag name (e.g. `v0.1.0`).
