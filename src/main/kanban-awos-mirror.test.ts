import { mkdtempSync, readFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import { readAwosKanbanMirror } from "./kanban";

describe("AWOS Kanban mirror", () => {
  it("reads the configured board without modifying its SQLite file", () => {
    const dir = mkdtempSync(join(tmpdir(), "hermes-one-awos-kanban-"));
    const dbPath = join(dir, "kanban.db");
    const db = new DatabaseSync(dbPath);
    db.exec(`
      CREATE TABLE tasks (
        id TEXT PRIMARY KEY, title TEXT NOT NULL, body TEXT, assignee TEXT,
        status TEXT NOT NULL, priority INTEGER, tenant TEXT,
        workspace_kind TEXT, workspace_path TEXT, created_by TEXT,
        created_at INTEGER, started_at INTEGER, completed_at INTEGER,
        result TEXT, skills TEXT, max_retries INTEGER
      )
    `);
    db.prepare(
      `
      INSERT INTO tasks VALUES (
        't_1', 'Review release', 'Read only', 'athena', 'ready', 5, NULL,
        'scratch', NULL, 'awos', 123, NULL, NULL, NULL, '["github"]', NULL
      )
    `,
    ).run();
    db.close();
    const before = readFileSync(dbPath);

    const tasks = readAwosKanbanMirror(dbPath);

    expect(tasks).toEqual([
      expect.objectContaining({
        id: "t_1",
        title: "Review release",
        assignee: "athena",
        status: "ready",
        priority: 5,
        skills: ["github"],
      }),
    ]);
    expect(readFileSync(dbPath)).toEqual(before);
  });
});
