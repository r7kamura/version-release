export type Inputs = {
  githubToken: string;
  tagPrefix: string;
  updateMajorTag: boolean;
  versionFile: string;
};

export function parseInputs(getInput: (name: string) => string): Inputs {
  const versionFile = getInput("version-file").trim();
  if (!versionFile) {
    throw new Error("version-file input is required.");
  }
  return {
    githubToken: getInput("github-token"),
    tagPrefix: getInput("tag-prefix"),
    updateMajorTag: parseBoolean(
      getInput("update-major-tag"),
      "update-major-tag",
    ),
    versionFile,
  };
}

function parseBoolean(value: string, name: string) {
  switch (value.trim().toLowerCase()) {
    case "true":
      return true;
    case "false":
    case "":
      return false;
    default:
      throw new Error(`${name} input must be "true" or "false".`);
  }
}
