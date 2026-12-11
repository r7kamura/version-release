import { appendFileSync } from "node:fs";
import { createGitHubClient } from "./github.ts";
import { parseGitHubToken } from "./inputs.ts";
import { release } from "./release.ts";
import { readVersion } from "./version.ts";

async function run() {
  const githubToken = parseGitHubToken(process.env);
  const version = await readVersion();
  const tag = `v${version}`;

  const { released, releaseUrl } = await release({
    client: createGitHubClient({
      apiUrl: process.env.GITHUB_API_URL || "https://api.github.com",
      fetch,
      repository: readEnvironmentVariable("GITHUB_REPOSITORY"),
      token: githubToken,
    }),
    sha: readEnvironmentVariable("GITHUB_SHA"),
    tag,
  });
  console.log(
    released
      ? `Created release ${tag}.`
      : `Release ${tag} already exists. Skipping.`,
  );
  setOutputs({ released, releaseUrl, tag });
}

function readEnvironmentVariable(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error(`${name} is not set.`);
  }
  return value;
}

function setOutputs({
  released,
  releaseUrl,
  tag,
}: {
  released: boolean;
  releaseUrl: string;
  tag: string;
}) {
  const path = process.env.GITHUB_OUTPUT;
  if (!path) {
    throw new Error("GITHUB_OUTPUT is not set.");
  }
  appendFileSync(
    path,
    `release-url=${releaseUrl}\nreleased=${released}\ntag=${tag}\n`,
  );
}

run().catch((error: unknown) => {
  console.error(
    `::error::${error instanceof Error ? error.message : String(error)}`,
  );
  process.exitCode = 1;
});
