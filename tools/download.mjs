import { mkdirSync, writeFileSync } from "node:fs";
import { createHash } from "node:crypto";
import sources from "../reference/sources.json" with { type: "json" };
mkdirSync("archives", { recursive: true });
for (const [name, s] of Object.entries(sources)) {
  const response = await fetch(s.url, { signal: AbortSignal.timeout(60000) });
  if (!response.ok) throw Error(name + " HTTP " + response.status);
  const data = Buffer.from(await response.arrayBuffer());
  if (createHash("sha256").update(data).digest("hex") !== s.sha256)
    throw Error(name + " checksum mismatch");
  writeFileSync("archives/" + name + ".csv", data);
}
