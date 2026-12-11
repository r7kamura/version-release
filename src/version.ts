import { readFile } from "node:fs/promises";

export async function readVersion() {
  let content: string;
  try {
    content = await readFile("VERSION", "utf8");
  } catch (error) {
    if (isErrorWithCode(error, "ENOENT")) {
      throw new Error("VERSION file not found.");
    }
    throw error;
  }
  const version = content.trim();
  if (!version) {
    throw new Error("VERSION file is empty.");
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
