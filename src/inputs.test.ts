import assert from "node:assert/strict";
import { test } from "node:test";
import { parseInputs } from "./inputs.ts";

function buildGetInput(values: Record<string, string>) {
  return (name: string) => values[name] ?? "";
}

test("returns inputs", () => {
  assert.deepEqual(
    parseInputs(
      buildGetInput({
        "github-token": "token",
        "tag-prefix": "v",
        "update-major-tag": "true",
        "version-file": "VERSION",
      }),
    ),
    {
      githubToken: "token",
      tagPrefix: "v",
      updateMajorTag: true,
      versionFile: "VERSION",
    },
  );
});

test("allows an empty tag prefix", () => {
  assert.equal(
    parseInputs(buildGetInput({ "version-file": "VERSION" })).tagPrefix,
    "",
  );
});

test("treats update-major-tag as false when it is false or empty", () => {
  for (const value of ["false", ""]) {
    assert.equal(
      parseInputs(
        buildGetInput({
          "update-major-tag": value,
          "version-file": "VERSION",
        }),
      ).updateMajorTag,
      false,
    );
  }
});

test("rejects an invalid update-major-tag", () => {
  assert.throws(
    () =>
      parseInputs(
        buildGetInput({ "update-major-tag": "yes", "version-file": "VERSION" }),
      ),
    { message: 'update-major-tag input must be "true" or "false".' },
  );
});

test("requires version-file", () => {
  assert.throws(() => parseInputs(buildGetInput({ "version-file": " " })), {
    message: "version-file input is required.",
  });
});
