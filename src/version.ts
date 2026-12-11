import { readFile } from "node:fs/promises";

export async function readVersion(path: string) {
  let content: string;
  try {
    content = await readFile(path, "utf8");
  } catch (error) {
    if (isErrorWithCode(error, "ENOENT")) {
      throw new Error(`Version file not found: ${path}`);
    }
    throw error;
  }
  const version = content.trim();
  if (!version) {
    throw new Error(`Version file is empty: ${path}`);
  }
  return version;
}

export function parseMajorVersion(version: string) {
  const match = /^(\d+)(?:\.|$)/.exec(version);
  if (!match) {
    throw new Error(`Cannot extract a major version from "${version}".`);
  }
  return match[1];
}

function isErrorWithCode(error: unknown, code: string) {
  return error instanceof Error && "code" in error && error.code === code;
}
