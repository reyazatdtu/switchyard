CREATE TABLE IF NOT EXISTS workspaces (
 id TEXT PRIMARY KEY,
 revision INTEGER NOT NULL DEFAULT 0,
 data TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS memberships (
 person TEXT NOT NULL,
 workspace TEXT NOT NULL REFERENCES workspaces(id) ON DELETE CASCADE,
 role TEXT NOT NULL CHECK(role IN ('owner','member','viewer')),
 PRIMARY KEY(person,workspace)
);
CREATE INDEX IF NOT EXISTS membership_workspace_idx ON memberships(workspace);
