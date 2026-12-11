import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { parseMajorVersion, readVersion } from "./version.ts";

async function writeVersionFile(content: string) {
  const path = join(
    await mkdtemp(join(tmpdir(), "version-release-")),
    "VERSION",
  );
  await writeFile(path, content);
  return path;
}

test("reads and trims the version", async () => {
  assert.equal(await readVersion(await writeVersionFile("0.1.0\n")), "0.1.0");
});

test("fails when the file does not exist", async () => {
  const path = join(tmpdir(), "version-release-missing", "VERSION");
  await assert.rejects(readVersion(path), {
    message: `Version file not found: ${path}`,
  });
});

test("fails when the file is empty", async () => {
  const path = await writeVersionFile(" \n");
  await assert.rejects(readVersion(path), {
    message: `Version file is empty: ${path}`,
  });
});

test("extracts the major version", () => {
  assert.equal(parseMajorVersion("0.1.0"), "0");
  assert.equal(parseMajorVersion("12.3.4-beta.1"), "12");
  assert.equal(parseMajorVersion("3"), "3");
});

test("fails to extract the major version from a non-numeric version", () => {
  assert.throws(() => parseMajorVersion("latest"), {
    message: 'Cannot extract a major version from "latest".',
  });
});
