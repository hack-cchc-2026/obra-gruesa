import { EventEmitter } from "node:events";
import { mkdirSync, readFileSync, renameSync, writeFileSync, existsSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const HERE = dirname(fileURLToPath(import.meta.url));
export const DATA_FILE = join(HERE, "..", ".data", "state.json");

export const TABLES = [
  "fronts", "actors", "workers", "constraints", "program_items", "program_reference",
  "site_updates", "messages", "findings", "calls", "adicionales", "llamadas", "avisos",
];

let counter = 0;
export function newId(prefix) {
  counter += 1;
  return `${prefix}-${Date.now().toString(36)}-${counter}`;
}

export function createStore({ file = DATA_FILE, persist = true } = {}) {
  const bus = new EventEmitter();
  bus.setMaxListeners(100);
  let state = emptyState();

  if (persist && existsSync(file)) {
    try {
      state = { ...emptyState(), ...JSON.parse(readFileSync(file, "utf8")) };
    } catch {
      // A save interrupted mid-write (older builds) leaves unreadable JSON; set it aside and
      // start empty so the seed can rebuild the scene instead of crashing every startup.
      console.warn(`Escena guardada ilegible (${file}); se aparta y se parte de la semilla`);
      try { renameSync(file, `${file}.corrupt`); } catch { /* the next save overwrites it */ }
    }
  }

  function save() {
    if (!persist) return;
    mkdirSync(dirname(file), { recursive: true });
    const tmp = `${file}.tmp-${process.pid}`;
    writeFileSync(tmp, JSON.stringify(state, null, 1));
    renameSync(tmp, file);
  }

  function emit(event) {
    save();
    bus.emit("change", event);
  }

  const store = {
    snapshot: () => structuredClone(state),
    meta: () => state.meta,
    setMeta(patch) {
      state.meta = { ...state.meta, ...patch };
      emit({ type: "update", table: "meta", row: state.meta });
      return state.meta;
    },
    all: (table) => state[table],
    get: (table, id) => state[table].find((r) => r.id === id) || null,
    find: (table, pred) => state[table].filter(pred),
    insert(table, row) {
      const r = { ...row, id: row.id || newId(table.slice(0, 3)) };
      state[table].push(r);
      emit({ type: "insert", table, row: r });
      return r;
    },
    update(table, id, patch) {
      const i = state[table].findIndex((r) => r.id === id);
      if (i < 0) throw new Error(`${table}/${id} not found`);
      state[table][i] = { ...state[table][i], ...patch };
      emit({ type: "update", table, row: state[table][i] });
      return state[table][i];
    },
    replace(next) {
      state = { ...emptyState(), ...structuredClone(next) };
      emit({ type: "reset", table: null, row: null });
    },
    now: () => state.meta.now,
    on: (fn) => bus.on("change", fn),
    off: (fn) => bus.off("change", fn),
  };
  return store;
}

function emptyState() {
  const s = { meta: { now: null, scene_step: 0, obra: {}, owner_id: null } };
  for (const t of TABLES) s[t] = [];
  return s;
}

export function readJson(path) {
  return JSON.parse(readFileSync(path, "utf8"));
}
