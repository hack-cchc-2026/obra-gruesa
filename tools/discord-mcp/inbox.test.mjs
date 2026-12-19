import assert from "node:assert/strict";
import { test } from "node:test";
import { agentChatThreads } from "./inbox.mjs";

test("follows open public threads of #agent-chat only", () => {
  const guild = {
    channels: [
      { id: "1", type: 4, name: "Agents" },
      { id: "2", type: 0, name: "agent-chat", parent_id: "1" },
      { id: "3", type: 0, name: "agent-status", parent_id: "1" },
      { id: "4", type: 0, name: "general" },
    ],
    threads: [
      { id: "10", type: 11, parent_id: "2" },
      { id: "11", type: 11, parent_id: "2", archived: true },
      { id: "12", type: 12, parent_id: "2" },
      { id: "13", type: 11, parent_id: "3" },
      { id: "14", type: 11, parent_id: "4" },
    ],
  };
  assert.deepEqual(agentChatThreads(guild).map(c => c.id), ["10"]);
});
