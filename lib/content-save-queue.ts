/** Antrean simpan konten situs: satu request berjalan pada satu waktu, selalu
 *  membawa base_version, dan hanya menimpa key yang memang diubah di halaman ini. */

export type SaveStatus = "idle" | "pending" | "saving" | "saved" | "error" | "conflict";

export interface ContentSnapshot {
  content: Record<string, unknown>;
  version: number;
}

interface Options {
  load: () => Promise<ContentSnapshot>;
  put: (content: Record<string, unknown>, baseVersion: number) => Promise<ContentSnapshot>;
  onStatus?: (status: SaveStatus, error?: unknown) => void;
  delayMs?: number;
}

function stable(value: unknown): string {
  return JSON.stringify(value, (_k, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)))
      : v,
  );
}

const isConflict = (err: unknown) => (err as { code?: string } | null)?.code === "ERR_CONTENT_CONFLICT";

export function createContentSaveQueue({ load, put, onStatus, delayMs = 2000 }: Options) {
  let base: ContentSnapshot | null = null;
  const pending = new Map<string, unknown>();
  let timer: ReturnType<typeof setTimeout> | null = null;
  let chain: Promise<boolean> = Promise.resolve(true);
  let conflicted = false;

  const stopTimer = () => {
    if (timer) clearTimeout(timer);
    timer = null;
  };

  async function run(retried = false): Promise<boolean> {
    if (!base || conflicted) return false;
    if (pending.size === 0) return true;
    const batch = [...pending];
    onStatus?.("saving");
    try {
      base = await put({ ...base.content, ...Object.fromEntries(batch) }, base.version);
      // Perubahan yang masuk selama request berjalan tetap menunggu giliran.
      for (const [key, value] of batch) if (pending.get(key) === value) pending.delete(key);
      onStatus?.(pending.size ? "pending" : "saved");
      return true;
    } catch (err) {
      if (isConflict(err) && !retried) {
        try {
          const latest = await load();
          // Aman diulang hanya kalau bagian yang kita ubah tidak disentuh sesi lain.
          const safe = batch.every(([key, value]) => {
            const theirs = stable(latest.content[key]);
            return theirs === stable(base!.content[key]) || theirs === stable(value);
          });
          if (safe) {
            base = latest;
            return run(true);
          }
        } catch (loadErr) {
          onStatus?.("error", loadErr);
          return false;
        }
      }
      conflicted = isConflict(err);
      onStatus?.(conflicted ? "conflict" : "error", err);
      return false;
    }
  }

  function flush(): Promise<boolean> {
    stopTimer();
    chain = chain.then(() => run());
    return chain;
  }

  /** Penulisan di luar PUT konten (mis. varian tampilan) yang ikut menaikkan
   *  versi draf. Berjalan bergiliran dengan antrean supaya tidak saling konflik;
   *  ketikan yang masuk selama request tetap menunggu gilirannya. */
  function external(write: (baseVersion: number) => Promise<ContentSnapshot>): Promise<void> {
    stopTimer();
    const job = chain.then(async () => {
      if (!(await run()) || !base) throw new Error("unsaved changes");
      onStatus?.("saving");
      try {
        base = await write(base.version);
        onStatus?.(pending.size ? "pending" : "saved");
      } catch (err) {
        conflicted = isConflict(err);
        onStatus?.(conflicted ? "conflict" : pending.size ? "pending" : "saved", err);
        throw err;
      }
    });
    chain = job.then(
      () => true,
      () => false,
    );
    return job;
  }

  return {
    external,
    /** Muat (ulang) dari server. Perubahan yang belum tersimpan dibuang. */
    async reload(): Promise<ContentSnapshot> {
      stopTimer();
      await chain;
      const snapshot = await load();
      base = snapshot;
      pending.clear();
      conflicted = false;
      onStatus?.("idle");
      return snapshot;
    },
    set(key: string, value: unknown) {
      if (!base) return;
      pending.set(key, value);
      if (conflicted) return;
      stopTimer();
      onStatus?.("pending");
      timer = setTimeout(() => void flush(), delayMs);
    },
    flush,
    hasUnsaved: () => pending.size > 0,
    version: (): number | null => base?.version ?? null,
    getContent: (): Record<string, unknown> => ({ ...base?.content, ...Object.fromEntries(pending) }),
  };
}
