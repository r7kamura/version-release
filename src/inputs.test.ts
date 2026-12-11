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
        "update-major-tag": "true",
      }),
    ),
    {
      githubToken: "token",
      updateMajorTag: true,
    },
  );
});

test("treats update-major-tag as false when it is false or empty", () => {
  for (const value of ["false", ""]) {
    assert.equal(
      parseInputs(buildGetInput({ "update-major-tag": value })).updateMajorTag,
      false,
    );
  }
});

test("rejects an invalid update-major-tag", () => {
  assert.throws(
    () => parseInputs(buildGetInput({ "update-major-tag": "yes" })),
    {
      message: 'update-major-tag input must be "true" or "false".',
    },
  );
});
