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
