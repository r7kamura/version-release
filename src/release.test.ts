import assert from "node:assert/strict";
import { test } from "node:test";
import { createGitHubClient, type Fetch } from "./github.ts";
import { release } from "./release.ts";

type Call = {
  body: unknown;
  headers: Record<string, string>;
  method: string;
  url: string;
};

type Route = {
  body?: unknown;
  method: string;
  path: string;
  status: number;
};

const releaseUrl = "https://github.com/octocat/hello/releases/tag/v0.1.0";
const sha = "abc123";

function buildClient(routes: Route[]) {
  const calls: Call[] = [];
  const fetch: Fetch = async (url, init) => {
    calls.push({
      body: init.body === undefined ? undefined : JSON.parse(init.body),
      headers: init.headers,
      method: init.method,
      url,
    });
    const route = routes.find(
      (candidate) =>
        candidate.method === init.method &&
        url === `https://api.github.com/repos/octocat/hello${candidate.path}`,
    );
    if (!route) {
      throw new Error(`Unexpected request: ${init.method} ${url}`);
    }
    return new Response(
      route.body === undefined ? null : JSON.stringify(route.body),
      { status: route.status },
    );
  };
  return {
    calls,
    client: createGitHubClient({
      apiUrl: "https://api.github.com",
      fetch,
      repository: "octocat/hello",
      token: "token",
    }),
  };
}

const missingRelease: Route = {
  method: "GET",
  path: "/releases/tags/v0.1.0",
  status: 404,
};
const existingRelease: Route = {
  body: { html_url: releaseUrl },
  method: "GET",
  path: "/releases/tags/v0.1.0",
  status: 200,
};
const createdRelease: Route = {
  body: { html_url: releaseUrl },
  method: "POST",
  path: "/releases",
  status: 201,
};

test("creates a release when none exists", async () => {
  const { calls, client } = buildClient([missingRelease, createdRelease]);
  assert.deepEqual(await release({ client, sha, tag: "v0.1.0" }), {
    released: true,
    releaseUrl,
  });
  assert.deepEqual(calls, [
    {
      body: undefined,
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer token",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      method: "GET",
      url: "https://api.github.com/repos/octocat/hello/releases/tags/v0.1.0",
    },
    {
      body: {
        generate_release_notes: true,
        name: "v0.1.0",
        tag_name: "v0.1.0",
        target_commitish: sha,
      },
      headers: {
        Accept: "application/vnd.github+json",
        Authorization: "Bearer token",
        "Content-Type": "application/json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      method: "POST",
      url: "https://api.github.com/repos/octocat/hello/releases",
    },
  ]);
});

test("skips everything when the release already exists", async () => {
  const { calls, client } = buildClient([existingRelease]);
  assert.deepEqual(
    await release({ client, majorTag: "v0", sha, tag: "v0.1.0" }),
    { released: false, releaseUrl },
  );
  assert.deepEqual(
    calls.map(({ method }) => method),
    ["GET"],
  );
});

test("propagates errors other than 404 when looking up a release", async () => {
  const { client } = buildClient([
    {
      body: { message: "Server Error" },
      method: "GET",
      path: "/releases/tags/v0.1.0",
      status: 500,
    },
  ]);
  await assert.rejects(release({ client, sha, tag: "v0.1.0" }), {
    message: "GET /releases/tags/v0.1.0 failed with status 500: Server Error",
  });
});

test("creates the major tag that does not exist", async () => {
  const { calls, client } = buildClient([
    missingRelease,
    createdRelease,
    { method: "GET", path: "/git/ref/tags/v0", status: 404 },
    { method: "POST", path: "/git/refs", status: 201 },
  ]);
  await release({ client, majorTag: "v0", sha, tag: "v0.1.0" });
  assert.deepEqual(
    calls.slice(2).map(({ body, method, url }) => ({ body, method, url })),
    [
      {
        body: undefined,
        method: "GET",
        url: "https://api.github.com/repos/octocat/hello/git/ref/tags/v0",
      },
      {
        body: { ref: "refs/tags/v0", sha },
        method: "POST",
        url: "https://api.github.com/repos/octocat/hello/git/refs",
      },
    ],
  );
});

test("force-updates the major tag that already exists", async () => {
  const { calls, client } = buildClient([
    missingRelease,
    createdRelease,
    { method: "GET", path: "/git/ref/tags/v0", status: 200 },
    { method: "PATCH", path: "/git/refs/tags/v0", status: 200 },
  ]);
  await release({ client, majorTag: "v0", sha, tag: "v0.1.0" });
  assert.deepEqual(
    calls.slice(2).map(({ body, method, url }) => ({ body, method, url })),
    [
      {
        body: undefined,
        method: "GET",
        url: "https://api.github.com/repos/octocat/hello/git/ref/tags/v0",
      },
      {
        body: { force: true, sha },
        method: "PATCH",
        url: "https://api.github.com/repos/octocat/hello/git/refs/tags/v0",
      },
    ],
  );
});

test("propagates errors other than 404 when looking up the major tag", async () => {
  const { client } = buildClient([
    missingRelease,
    createdRelease,
    { method: "GET", path: "/git/ref/tags/v0", status: 403 },
  ]);
  await assert.rejects(
    release({ client, majorTag: "v0", sha, tag: "v0.1.0" }),
    { message: "GET /git/ref/tags/v0 failed with status 403" },
  );
});
