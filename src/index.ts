import * as core from "@actions/core";
import * as github from "@actions/github";
import { parseInputs } from "./inputs.ts";
import { release } from "./release.ts";
import { parseMajorVersion, readVersion } from "./version.ts";

async function run() {
  const inputs = parseInputs((name) => core.getInput(name));
  const version = await readVersion(inputs.versionFile);
  const tag = `${inputs.tagPrefix}${version}`;
  const majorTag = inputs.updateMajorTag
    ? `${inputs.tagPrefix}${parseMajorVersion(version)}`
    : undefined;
  const { context } = github;

  const { released, releaseUrl } = await release({
    client: github.getOctokit(inputs.githubToken),
    majorTag,
    repository: context.repo,
    sha: context.sha,
    tag,
  });
  core.info(
    released
      ? `Created release ${tag}.`
      : `Release ${tag} already exists. Skipping.`,
  );
  core.setOutput("release-url", releaseUrl);
  core.setOutput("released", String(released));
  core.setOutput("tag", tag);
}

run().catch((error: unknown) => {
  core.setFailed(error instanceof Error ? error.message : String(error));
});
