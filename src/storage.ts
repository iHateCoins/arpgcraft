import { decode, pack, unpack } from "./backup.ts";
import type { World } from "./game.ts";
const legacy = "artificer.alpha.1";
const histories = ["sales", "purchases", "receipts"] as const;
const page = 128;
type Head = { core: string; sizes: number[]; checkpoint: number };
function request<T>(r: IDBRequest<T>) {
  return new Promise<T>((resolve, reject) => {
    r.onsuccess = () => resolve(r.result);
    r.onerror = () => reject(r.error);
  });
}
export class Saves {
  private db!: IDBDatabase;
  private revision = 0;
  private head?: Head;
  private queue = Promise.resolve();
  private migrated = false;
  private ready = false;
  backup?: string;
  get checkpoint() {
    return this.head?.checkpoint;
  }
  async open() {
    const req = indexedDB.open("the-last-artificer", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("town");
    this.db = await request(req);
    this.db.onversionchange = () => this.db.close();
    const store = this.db.transaction("town").objectStore("town");
    // Read metadata and all history pages from the same transaction.
    const [metadata, pages] = await Promise.all([
      Promise.all(
        ["revision", "head", "backup"].map((k) => request(store.get(k))),
      ),
      Promise.all(
        histories.map((k) =>
          request(store.getAll(IDBKeyRange.bound([k, 0], [k, Infinity]))),
        ),
      ),
    ]);
    const [rev, head, backup] = metadata;
    this.revision = rev ?? 0;
    this.backup = backup;
    this.head = head;
    if (!head) {
      if (this.revision) throw Error("Missing save");
      const old = localStorage.getItem(legacy);
      const w = old ? decode(old) : undefined;
      this.migrated = !!old;
      this.ready = true;
      return w;
    }
    const core = JSON.parse(head.core);
    histories.forEach((k, i) => {
      core.market[k] = pages[i].flat();
      if (core.market[k].length !== head.sizes[i])
        throw Error("Incomplete ledger");
    });
    const world = decode(JSON.stringify(core));
    this.ready = true;
    return world;
  }
  recover() {
    if (!this.backup) throw Error("Missing checkpoint");
    return unpack(this.backup);
  }
  save(
    w: World,
    mode: "auto" | "reset" | "import" | "recover" = "auto",
    previous?: World,
  ) {
    const task = this.queue.then(() => this.commit(w, mode, previous));
    this.queue = task.catch(() => {});
    return task;
  }
  async flush() {
    await this.queue;
  }
  private commit(w: World, mode: string, previous?: World) {
    if (!this.db || (!this.ready && mode === "auto"))
      throw Error("Storage unavailable");
    const replace = mode !== "auto";
    const market = { ...w.market, sales: [], purchases: [], receipts: [] };
    const now = Date.now();
    const rotate =
      replace || !this.backup || now - (this.checkpoint ?? 0) >= 900000;
    const backup = rotate ? pack(previous ?? w) : this.backup;
    const head: Head = {
      core: JSON.stringify({ ...w, market }),
      sizes: histories.map((k) => w.market[k].length),
      checkpoint: rotate ? now : this.checkpoint!,
    };
    return new Promise<void>((resolve, reject) => {
      const tx = this.db.transaction("town", "readwrite");
      const store = tx.objectStore("town");
      const get = store.get("revision");
      let stale = false;
      get.onsuccess = () => {
        if ((get.result ?? 0) !== this.revision) {
          stale = true;
          tx.abort();
          return;
        }
        if (replace) store.clear();
        // Each ledger is append-only. Rewrite only its last partial page and new pages.
        histories.forEach((k, i) => {
          const from = replace ? 0 : (this.head?.sizes[i] ?? 0);
          if (from === head.sizes[i]) return;
          for (
            let j = Math.floor(from / page) * page;
            j < head.sizes[i];
            j += page
          )
            store.put(w.market[k].slice(j, Math.min(head.sizes[i], j + page)), [
              k,
              j,
            ]);
        });
        store.put(head, "head");
        if (rotate) store.put(backup, "backup");
        store.put(this.revision + 1, "revision");
      };
      tx.onabort = () =>
        reject(
          Error(
            stale ? "Another tab saved this town." : "Browser storage failed.",
          ),
        );
      tx.oncomplete = () => {
        this.head = head;
        this.backup = backup;
        this.revision++;
        this.ready = true;
        if (this.migrated || replace) {
          try {
            localStorage.removeItem(legacy);
          } catch {}
          this.migrated = false;
        }
        resolve();
      };
    });
  }
}
