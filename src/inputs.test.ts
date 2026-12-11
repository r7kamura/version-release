import assert from "node:assert/strict";
import { test } from "node:test";
import { parseGitHubToken } from "./inputs.ts";

test("returns the trimmed github-token", () => {
  assert.equal(parseGitHubToken({ "INPUT_GITHUB-TOKEN": " token " }), "token");
});

test("requires github-token", () => {
  assert.throws(() => parseGitHubToken({ "INPUT_GITHUB-TOKEN": " " }), {
    message: "github-token input is required.",
  });
});
