import assert from "node:assert/strict";
import { test } from "node:test";
import { type Client, release } from "./release.ts";

type Call = { method: string; params: unknown };

function buildClient(options: {
  existingRefs?: string[];
  existingTags?: string[];
  failWith?: { method: string; status: number };
}) {
  const calls: Call[] = [];
  const respond = async (method: string, params: unknown, exists: boolean) => {
    calls.push({ method, params });
    if (options.failWith?.method === method) {
      throw Object.assign(new Error("failed"), {
        status: options.failWith.status,
      });
    }
    if (!exists) {
      throw Object.assign(new Error("Not Found"), { status: 404 });
    }
    return { data: { html_url: releaseUrl } };
  };
  const client: Client = {
    rest: {
      git: {
        createRef: (params) => respond("createRef", params, true),
        getRef: (params) =>
          respond(
            "getRef",
            params,
            !!options.existingRefs?.includes(params.ref),
          ),
        updateRef: (params) => respond("updateRef", params, true),
      },
      repos: {
        createRelease: (params) => respond("createRelease", params, true),
        getReleaseByTag: (params) =>
          respond(
            "getReleaseByTag",
            params,
            !!options.existingTags?.includes(params.tag),
          ),
      },
    },
  };
  return { calls, client };
}

const repository = { owner: "octocat", repo: "hello" };
const releaseUrl = "https://github.com/octocat/hello/releases/tag/v0.1.0";
const sha = "abc123";

test("creates a release when none exists", async () => {
  const { calls, client } = buildClient({});
  assert.deepEqual(await release({ client, repository, sha, tag: "v0.1.0" }), {
    released: true,
    releaseUrl,
  });
  assert.deepEqual(calls, [
    { method: "getReleaseByTag", params: { ...repository, tag: "v0.1.0" } },
    {
      method: "createRelease",
      params: {
        ...repository,
        generate_release_notes: true,
        name: "v0.1.0",
        tag_name: "v0.1.0",
        target_commitish: sha,
      },
    },
  ]);
});

test("skips everything when the release already exists", async () => {
  const { calls, client } = buildClient({ existingTags: ["v0.1.0"] });
  assert.deepEqual(
    await release({
      client,
      majorTag: "v0",
      repository,
      sha,
      tag: "v0.1.0",
    }),
    { released: false, releaseUrl },
  );
  assert.deepEqual(
    calls.map(({ method }) => method),
    ["getReleaseByTag"],
  );
});

test("propagates errors other than 404 when looking up a release", async () => {
  const { client } = buildClient({
    failWith: { method: "getReleaseByTag", status: 500 },
  });
  await assert.rejects(release({ client, repository, sha, tag: "v0.1.0" }), {
    status: 500,
  });
});

test("does not touch the major tag when majorTag is not given", async () => {
  const { calls, client } = buildClient({});
  await release({ client, repository, sha, tag: "v0.1.0" });
  assert.deepEqual(
    calls.map(({ method }) => method),
    ["getReleaseByTag", "createRelease"],
  );
});

test("creates the major tag that does not exist", async () => {
  const { calls, client } = buildClient({});
  await release({ client, majorTag: "v0", repository, sha, tag: "v0.1.0" });
  assert.deepEqual(calls.slice(2), [
    { method: "getRef", params: { ...repository, ref: "tags/v0" } },
    {
      method: "createRef",
      params: { ...repository, ref: "refs/tags/v0", sha },
    },
  ]);
});

test("force-updates the major tag that already exists", async () => {
  const { calls, client } = buildClient({ existingRefs: ["tags/v0"] });
  await release({ client, majorTag: "v0", repository, sha, tag: "v0.1.0" });
  assert.deepEqual(calls.slice(2), [
    { method: "getRef", params: { ...repository, ref: "tags/v0" } },
    {
      method: "updateRef",
      params: { ...repository, force: true, ref: "tags/v0", sha },
    },
  ]);
});

test("propagates errors other than 404 when looking up the major tag", async () => {
  const { client } = buildClient({
    failWith: { method: "getRef", status: 403 },
  });
  await assert.rejects(
    release({ client, majorTag: "v0", repository, sha, tag: "v0.1.0" }),
    { status: 403 },
  );
});
