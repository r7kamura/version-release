export type Repository = {
  owner: string;
  repo: string;
};

export type Client = {
  rest: {
    git: {
      createRef(
        params: Repository & { ref: string; sha: string },
      ): Promise<unknown>;
      getRef(params: Repository & { ref: string }): Promise<unknown>;
      updateRef(
        params: Repository & { force: boolean; ref: string; sha: string },
      ): Promise<unknown>;
    };
    repos: {
      createRelease(
        params: Repository & {
          generate_release_notes: boolean;
          name: string;
          tag_name: string;
          target_commitish: string;
        },
      ): Promise<ReleaseResponse>;
      getReleaseByTag(
        params: Repository & { tag: string },
      ): Promise<ReleaseResponse>;
    };
  };
};

type ReleaseResponse = {
  data: {
    html_url: string;
  };
};

export type ReleaseResult = {
  released: boolean;
  releaseUrl: string;
};

type Target = {
  client: Client;
  repository: Repository;
  sha: string;
  tag: string;
};

export async function release({
  majorTag,
  ...target
}: Target & { majorTag?: string }) {
  const result = await createReleaseIfMissing(target);
  if (result.released && majorTag) {
    await pointTagTo({ ...target, tag: majorTag });
  }
  return result;
}

async function createReleaseIfMissing({
  client,
  repository,
  sha,
  tag,
}: Target): Promise<ReleaseResult> {
  const existing = await findRelease(() =>
    client.rest.repos.getReleaseByTag({ ...repository, tag }),
  );
  if (existing) {
    return { released: false, releaseUrl: existing.data.html_url };
  }
  const created = await client.rest.repos.createRelease({
    ...repository,
    generate_release_notes: true,
    name: tag,
    tag_name: tag,
    target_commitish: sha,
  });
  return { released: true, releaseUrl: created.data.html_url };
}

async function pointTagTo({ client, repository, sha, tag }: Target) {
  const ref = `tags/${tag}`;
  if (await exists(() => client.rest.git.getRef({ ...repository, ref }))) {
    await client.rest.git.updateRef({ ...repository, force: true, ref, sha });
  } else {
    await client.rest.git.createRef({
      ...repository,
      ref: `refs/${ref}`,
      sha,
    });
  }
}

async function exists(request: () => Promise<unknown>) {
  return (await findRelease(request)) !== undefined;
}

async function findRelease<T>(request: () => Promise<T>) {
  try {
    return await request();
  } catch (error) {
    if (isNotFoundError(error)) {
      return undefined;
    }
    throw error;
  }
}

function isNotFoundError(error: unknown) {
  return (
    typeof error === "object" &&
    error !== null &&
    "status" in error &&
    error.status === 404
  );
}
