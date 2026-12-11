export type Inputs = {
  githubToken: string;
  updateMajorTag: boolean;
};

export function parseInputs(getInput: (name: string) => string): Inputs {
  return {
    githubToken: getInput("github-token"),
    updateMajorTag: parseBoolean(getInput("update-major-tag")),
  };
}

function parseBoolean(value: string) {
  switch (value.trim().toLowerCase()) {
    case "true":
      return true;
    case "false":
    case "":
      return false;
    default:
      throw new Error(`update-major-tag input must be "true" or "false".`);
  }
}
