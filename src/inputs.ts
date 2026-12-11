export type Inputs = {
  githubToken: string;
  updateMajorTag: boolean;
};

export function parseInputs(env: NodeJS.ProcessEnv): Inputs {
  const githubToken = env["INPUT_GITHUB-TOKEN"]?.trim() ?? "";
  if (!githubToken) {
    throw new Error("github-token input is required.");
  }
  return {
    githubToken,
    updateMajorTag: parseBoolean(env["INPUT_UPDATE-MAJOR-TAG"]?.trim() ?? ""),
  };
}

function parseBoolean(value: string) {
  switch (value.toLowerCase()) {
    case "true":
      return true;
    case "false":
    case "":
      return false;
    default:
      throw new Error('update-major-tag input must be "true" or "false".');
  }
}
