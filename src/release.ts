import {
  type GitHubClient,
  readHtmlUrl,
  throwResponseError,
} from "./github.ts";

export type ReleaseResult = {
  released: boolean;
  releaseUrl: string;
};

export async function release({
  client,
  majorTag,
  sha,
  tag,
}: {
  client: GitHubClient;
  majorTag?: string;
  sha: string;
  tag: string;
}): Promise<ReleaseResult> {
  const result = await createReleaseIfMissing({ client, sha, tag });
  if (result.released && majorTag) {
    await pointTagTo({ client, sha, tag: majorTag });
  }
  return result;
}

async function createReleaseIfMissing({
  client,
  sha,
  tag,
}: {
  client: GitHubClient;
  sha: string;
  tag: string;
}): Promise<ReleaseResult> {
  const path = `/releases/tags/${encodeURIComponent(tag)}`;
  const existing = await client.request("GET", path);
  if (existing.status === 200) {
    return { released: false, releaseUrl: readHtmlUrl(existing.data) };
  }
  if (existing.status !== 404) {
    throwResponseError("GET", path, existing.status, existing.data);
  }
  const created = await client.request("POST", "/releases", {
    generate_release_notes: true,
    name: tag,
    tag_name: tag,
    target_commitish: sha,
  });
  if (created.status !== 201) {
    throwResponseError("POST", "/releases", created.status, created.data);
  }
  return { released: true, releaseUrl: readHtmlUrl(created.data) };
}

async function pointTagTo({
  client,
  sha,
  tag,
}: {
  client: GitHubClient;
  sha: string;
  tag: string;
}) {
  const path = `/git/ref/tags/${encodeURIComponent(tag)}`;
  const existing = await client.request("GET", path);
  if (existing.status === 200) {
    const updatePath = `/git/refs/tags/${encodeURIComponent(tag)}`;
    const updated = await client.request("PATCH", updatePath, {
      force: true,
      sha,
    });
    if (updated.status !== 200) {
      throwResponseError("PATCH", updatePath, updated.status, updated.data);
    }
    return;
  }
  if (existing.status !== 404) {
    throwResponseError("GET", path, existing.status, existing.data);
  }
  const created = await client.request("POST", "/git/refs", {
    ref: `refs/tags/${tag}`,
    sha,
  });
  if (created.status !== 201) {
    throwResponseError("POST", "/git/refs", created.status, created.data);
  }
}
