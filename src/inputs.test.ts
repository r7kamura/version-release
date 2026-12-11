import assert from "node:assert/strict";
import { test } from "node:test";
import { parseInputs } from "./inputs.ts";

test("returns inputs", () => {
  assert.deepEqual(
    parseInputs({
      "INPUT_GITHUB-TOKEN": "token",
      "INPUT_UPDATE-MAJOR-TAG": " true ",
    }),
    {
      githubToken: "token",
      updateMajorTag: true,
    },
  );
});

test("treats update-major-tag as false when it is false or empty", () => {
  for (const value of ["false", ""]) {
    assert.equal(
      parseInputs({
        "INPUT_GITHUB-TOKEN": "token",
        "INPUT_UPDATE-MAJOR-TAG": value,
      }).updateMajorTag,
      false,
    );
  }
});

test("rejects an invalid update-major-tag", () => {
  assert.throws(
    () =>
      parseInputs({
        "INPUT_GITHUB-TOKEN": "token",
        "INPUT_UPDATE-MAJOR-TAG": "yes",
      }),
    { message: 'update-major-tag input must be "true" or "false".' },
  );
});

test("requires github-token", () => {
  assert.throws(() => parseInputs({ "INPUT_GITHUB-TOKEN": " " }), {
    message: "github-token input is required.",
  });
});
