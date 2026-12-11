import assert from "node:assert/strict";
import { spawn } from "node:child_process";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { createServer } from "node:http";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";

const entrypointPath = fileURLToPath(new URL("./index.ts", import.meta.url));
const releaseUrl = "https://github.com/octocat/hello/releases/tag/v0.1.0";

async function runAction(options: { releaseExists: boolean }) {
  const requests: string[] = [];
  const server = createServer((request, response) => {
    requests.push(`${request.method} ${request.url}`);
    if (request.method === "GET") {
      response.statusCode = options.releaseExists ? 200 : 404;
    } else {
      response.statusCode = 201;
    }
    response.end(JSON.stringify({ html_url: releaseUrl }));
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  if (address === null || typeof address === "string") {
    throw new Error("Server is not listening on a port.");
  }

  const directoryPath = mkdtempSync(join(tmpdir(), "version-release-"));
  writeFileSync(join(directoryPath, "VERSION"), "0.1.0\n");
  const outputPath = join(directoryPath, "output");
  writeFileSync(outputPath, "");
  const child = spawn(process.execPath, [entrypointPath], {
    cwd: directoryPath,
    env: {
      GITHUB_API_URL: `http://127.0.0.1:${address.port}`,
      GITHUB_OUTPUT: outputPath,
      GITHUB_REPOSITORY: "octocat/hello",
      GITHUB_SHA: "abc123",
      "INPUT_GITHUB-TOKEN": "token",
    },
  });
  let stderr = "";
  child.stderr.setEncoding("utf8");
  child.stderr.on("data", (chunk: string) => {
    stderr += chunk;
  });
  const status = await new Promise<number | null>((resolve) => {
    child.on("close", resolve);
  });
  await new Promise<void>((resolve) => server.close(() => resolve()));
  return {
    output: readFileSync(outputPath, "utf8"),
    requests,
    status,
    stderr,
  };
}

test("writes outputs when a release is created", async () => {
  const result = await runAction({ releaseExists: false });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.output,
    `release-url=${releaseUrl}\nreleased=true\ntag=v0.1.0\n`,
  );
  assert.deepEqual(result.requests, [
    "GET /repos/octocat/hello/releases/tags/v0.1.0",
    "POST /repos/octocat/hello/releases",
  ]);
});

test("writes outputs when the release already exists", async () => {
  const result = await runAction({ releaseExists: true });
  assert.equal(result.status, 0, result.stderr);
  assert.equal(
    result.output,
    `release-url=${releaseUrl}\nreleased=false\ntag=v0.1.0\n`,
  );
  assert.deepEqual(result.requests, [
    "GET /repos/octocat/hello/releases/tags/v0.1.0",
  ]);
});
