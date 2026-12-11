export function parseGitHubToken(env: NodeJS.ProcessEnv) {
  const githubToken = env["INPUT_GITHUB-TOKEN"]?.trim() ?? "";
  if (!githubToken) {
    throw new Error("github-token input is required.");
  }
  return githubToken;
}
