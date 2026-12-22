# version-release

Create a GitHub Release just by updating the `VERSION` file.

Put the version in a `VERSION` file in the repository root:

```text
0.1.0
```

When this action runs, it creates the tag `v0.1.0` and a GitHub Release for it.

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
