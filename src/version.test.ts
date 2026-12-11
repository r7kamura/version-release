import assert from "node:assert/strict";
import { mkdtemp, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, test } from "node:test";
import { readVersion } from "./version.ts";

const originalDirectoryPath = process.cwd();

afterEach(() => {
  process.chdir(originalDirectoryPath);
});

async function changeToTemporaryDirectory() {
  process.chdir(await mkdtemp(join(tmpdir(), "version-release-")));
}

test("reads and trims the version", async () => {
  await changeToTemporaryDirectory();
  await writeFile("VERSION", "0.1.0\n");
  assert.equal(await readVersion(), "0.1.0");
});

test("fails when the file does not exist", async () => {
  await changeToTemporaryDirectory();
  await assert.rejects(readVersion(), {
    message: "VERSION file not found.",
  });
});

test("fails when the file is empty", async () => {
  await changeToTemporaryDirectory();
  await writeFile("VERSION", " \n");
  await assert.rejects(readVersion(), {
    message: "VERSION file is empty.",
  });
});
