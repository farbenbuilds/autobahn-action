import assert from "node:assert/strict";
import { mkdir, mkdtemp, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { describe, it } from "node:test";

import {
  buildArtifactUrl,
  DEFAULT_FILE_SYSTEM_READER,
  getEnvironmentSkipReason,
  listRegularFiles,
  uploadReport,
} from "../../src/artifact/upload-report.ts";

import type {
  ArtifactContext,
  ArtifactSettings,
  DirectoryEntry,
  EntryStats,
  FileSystemReader,
} from "../../src/artifact/upload-report.ts";

const SETTINGS: ArtifactSettings = {
  enabled: true,
  name: "autobahn-report",
  retentionDays: 30,
  directory: "/tmp/autobahn-reports",
};

const CONTEXT: ArtifactContext = {
  isGitHubActions: true,
  hasRuntimeToken: true,
  hasResultsUrl: true,
  serverUrl: "https://github.com",
  repository: "owner/repository",
  runId: "12345",
};

function unknownEntry(name: string): DirectoryEntry {
  return {
    name,
    isFile: () => false,
    isDirectory: () => false,
    isSymbolicLink: () => false,
  };
}

function statsFor(kind: "file" | "directory" | "symbolic-link"): EntryStats {
  return {
    isFile: () => kind === "file",
    isDirectory: () => kind === "directory",
    isSymbolicLink: () => kind === "symbolic-link",
  };
}

describe("getEnvironmentSkipReason", () => {
  it("preserves skip priority", () => {
    assert.equal(
      getEnvironmentSkipReason(
        { ...SETTINGS, enabled: false },
        {
          ...CONTEXT,
          isGitHubActions: false,
          hasRuntimeToken: false,
          hasResultsUrl: false,
          serverUrl: "https://ghes.example.com",
        },
      ),
      "disabled",
    );
    assert.equal(
      getEnvironmentSkipReason(SETTINGS, {
        ...CONTEXT,
        isGitHubActions: false,
        hasRuntimeToken: false,
        hasResultsUrl: false,
        serverUrl: "https://ghes.example.com",
      }),
      "not-actions",
    );
    assert.equal(
      getEnvironmentSkipReason(SETTINGS, {
        ...CONTEXT,
        hasRuntimeToken: false,
        hasResultsUrl: false,
        serverUrl: "https://ghes.example.com",
      }),
      "missing-token",
    );
    assert.equal(
      getEnvironmentSkipReason(SETTINGS, {
        ...CONTEXT,
        hasResultsUrl: false,
        serverUrl: "https://ghes.example.com",
      }),
      "missing-results-url",
    );
    assert.equal(
      getEnvironmentSkipReason(SETTINGS, {
        ...CONTEXT,
        serverUrl: "https://ghes.example.com",
      }),
      "unsupported-host",
    );
  });

  it("accepts github.com, ghe.com tenants, and localhost hosts", () => {
    assert.equal(getEnvironmentSkipReason(SETTINGS, CONTEXT), undefined);
    assert.equal(
      getEnvironmentSkipReason(SETTINGS, {
        ...CONTEXT,
        serverUrl: "https://tenant.ghe.com",
      }),
      undefined,
    );
    assert.equal(
      getEnvironmentSkipReason(SETTINGS, {
        ...CONTEXT,
        serverUrl: "http://runner.localhost:8080",
      }),
      undefined,
    );
  });
});

describe("listRegularFiles", () => {
  it("returns sorted nested regular files", async () => {
    const root = await mkdtemp(join(tmpdir(), "autobahn-files-"));

    try {
      await mkdir(join(root, "servers"));
      await writeFile(join(root, "summary.json"), "{}\n");
      await writeFile(join(root, "servers", "index.json"), "{}\n");

      const files = await listRegularFiles(root);

      assert.deepEqual(
        files.map((file) => file.relativePath),
        ["servers/index.json", "summary.json"],
      );
      assert.equal(files[0]?.absolutePath, join(root, "servers", "index.json"));
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("skips symbolic links to files and does not traverse symbolic directories", async () => {
    const root = await mkdtemp(join(tmpdir(), "autobahn-files-"));

    try {
      await mkdir(join(root, "real"));
      await writeFile(join(root, "real", "inside.txt"), "inside\n");
      await writeFile(join(root, "regular.txt"), "regular\n");
      await symlink(join(root, "regular.txt"), join(root, "file-link"), "file");
      await symlink(join(root, "real"), join(root, "directory-link"), "dir");

      const files = await listRegularFiles(root);
      const relativePaths = files.map((file) => file.relativePath);

      assert.deepEqual(relativePaths, ["real/inside.txt", "regular.txt"]);
      assert.equal(relativePaths.includes("file-link"), false);
      assert.equal(relativePaths.includes("directory-link/inside.txt"), false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("skips nested and dangling symbolic links while keeping regular nested files", async () => {
    const root = await mkdtemp(join(tmpdir(), "autobahn-files-"));

    try {
      await mkdir(join(root, "reports", "nested"), { recursive: true });
      await mkdir(join(root, "reports", "other"), { recursive: true });
      await writeFile(join(root, "top.txt"), "top\n");
      await writeFile(join(root, "reports", "nested", "regular.json"), "{}\n");
      await writeFile(join(root, "reports", "other", "secret.json"), "{}\n");
      await symlink(join(root, "top.txt"), join(root, "reports", "nested", "file-link"), "file");
      await symlink(
        join(root, "reports", "other"),
        join(root, "reports", "nested", "directory-link"),
        "dir",
      );
      await symlink(
        join(root, "missing.json"),
        join(root, "reports", "nested", "dangling"),
        "file",
      );
      await symlink(join(root, "missing.txt"), join(root, "dangling-file-link"), "file");
      await symlink(join(root, "missing-directory"), join(root, "dangling-directory-link"), "dir");

      const files = await listRegularFiles(root);
      const relativePaths = files.map((file) => file.relativePath);

      assert.deepEqual(relativePaths, [
        "reports/nested/regular.json",
        "reports/other/secret.json",
        "top.txt",
      ]);
      assert.equal(relativePaths.includes("reports/nested/file-link"), false);
      assert.equal(relativePaths.includes("reports/nested/directory-link/secret.json"), false);
      assert.equal(relativePaths.includes("reports/nested/dangling"), false);
      assert.equal(relativePaths.includes("dangling-file-link"), false);
      assert.equal(relativePaths.includes("dangling-directory-link"), false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("resolves unknown directory entry types through lstat", async () => {
    const root = join(tmpdir(), "autobahn-fake-report");
    const nestedDirectory = join(root, "nested");

    const entries = new Map<string, DirectoryEntry[]>([
      [root, [unknownEntry("file.json"), unknownEntry("link"), unknownEntry("nested")]],
      [nestedDirectory, [unknownEntry("inside.json")]],
    ]);

    const stats = new Map<string, EntryStats>([
      [join(root, "file.json"), statsFor("file")],
      [join(root, "link"), statsFor("symbolic-link")],
      [nestedDirectory, statsFor("directory")],
      [join(nestedDirectory, "inside.json"), statsFor("file")],
    ]);

    const reader: FileSystemReader = {
      readDirectory: async (directory) => entries.get(directory) ?? [],
      lstat: async (path) => {
        const found = stats.get(path);

        if (found === undefined) {
          throw new Error(`unexpected lstat: ${path}`);
        }

        return found;
      },
    };

    const files = await listRegularFiles(root, reader);
    const relativePaths = files.map((file) => file.relativePath);

    assert.deepEqual(relativePaths, ["file.json", "nested/inside.json"]);
    assert.equal(relativePaths.includes("link"), false);
  });

  it("omits fuzzingclient.json from the artifact file list", async () => {
    const root = await mkdtemp(join(tmpdir(), "autobahn-files-"));

    try {
      await writeFile(join(root, "fuzzingclient.json"), '{"servers":[]}\n');
      await writeFile(join(root, "summary.json"), "{}\n");
      await writeFile(join(root, "summary.md"), "# report\n");

      const files = await listRegularFiles(root);
      const relativePaths = files.map((file) => file.relativePath);

      assert.deepEqual(relativePaths, ["summary.json", "summary.md"]);
      assert.equal(relativePaths.includes("fuzzingclient.json"), false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });

  it("returns an empty list for an empty root", async () => {
    const root = await mkdtemp(join(tmpdir(), "autobahn-files-"));

    try {
      assert.deepEqual(await listRegularFiles(root), []);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("DEFAULT_FILE_SYSTEM_READER", () => {
  it("keeps lstat semantics for file symbolic links", async () => {
    const root = await mkdtemp(join(tmpdir(), "autobahn-reader-"));

    try {
      const target = join(root, "target.txt");
      const link = join(root, "target-link");

      await writeFile(target, "target\n");
      await symlink(target, link, "file");

      const stats = await DEFAULT_FILE_SYSTEM_READER.lstat(link);

      assert.equal(stats.isSymbolicLink(), true);
      assert.equal(stats.isFile(), false);
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});

describe("buildArtifactUrl", () => {
  it("builds the run artifact URL", () => {
    assert.equal(
      buildArtifactUrl(CONTEXT, 99),
      "https://github.com/owner/repository/actions/runs/12345/artifacts/99",
    );
  });

  it("trims a trailing slash from the server URL", () => {
    assert.equal(
      buildArtifactUrl({ ...CONTEXT, serverUrl: "https://github.com/" }, 1),
      "https://github.com/owner/repository/actions/runs/12345/artifacts/1",
    );
  });

  it("requires a repository and run id", () => {
    assert.equal(buildArtifactUrl({ ...CONTEXT, repository: undefined }, 1), undefined);
    assert.equal(buildArtifactUrl({ ...CONTEXT, runId: undefined }, 1), undefined);
  });
});

describe("uploadReport", () => {
  it("skips before touching the filesystem when disabled", async () => {
    const result = await uploadReport({ ...SETTINGS, enabled: false }, CONTEXT);

    assert.deepEqual(result, { kind: "skipped", reason: "disabled" });
  });

  it("skips an empty report directory", async () => {
    const root = await mkdtemp(join(tmpdir(), "autobahn-upload-"));

    try {
      const result = await uploadReport({ ...SETTINGS, directory: root }, CONTEXT);

      assert.deepEqual(result, { kind: "skipped", reason: "no-files" });
    } finally {
      await rm(root, { recursive: true, force: true });
    }
  });
});
