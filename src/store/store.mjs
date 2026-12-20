import { EventEmitter } from "node:events";
import { mkdirSync, readFileSync, renameSync, writeFileSync } from "node:fs";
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

function readScene(file) {
  let contents;
  try {
    contents = readFileSync(file, "utf8");
  } catch (error) {
    if (error.code === "ENOENT") return {};
    throw error;
  }

  try {
    return JSON.parse(contents);
  } catch (error) {
    if (!(error instanceof SyntaxError)) throw error;
    const backup = `${file}.corrupt`;
    renameSync(file, backup);
    console.warn(`La escena guardada contiene JSON inválido. Se respaldó en ${backup}.`);
    return {};
  }
}

export function createStore({ file = DATA_FILE, persist = true } = {}) {
  const bus = new EventEmitter();
  bus.setMaxListeners(100);
  let state = persist ? { ...emptyState(), ...readScene(file) } : emptyState();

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
