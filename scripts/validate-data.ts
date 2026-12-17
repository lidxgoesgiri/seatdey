import { existsSync, readdirSync, readFileSync } from "node:fs";
import { basename, join } from "node:path";
import { validateDataset } from "../src/data/validate";

const dir = join(process.cwd(), "data");
const read = (path: string): unknown => (existsSync(path) ? JSON.parse(readFileSync(path, "utf8")) : undefined);

const instDir = join(dir, "institutions");
const institutions = Object.fromEntries(
  (existsSync(instDir) ? readdirSync(instDir).filter((f) => f.endsWith(".json")) : []).map((f) => [basename(f, ".json"), read(join(instDir, f))]),
);

const { errors, warnings } = validateDataset(
  {
    national: read(join(dir, "national.json")),
    fields: read(join(dir, "fields.json")),
    demoProfiles: read(join(dir, "demo-profiles.json")),
    institutions,
  },
  new Date().toISOString().slice(0, 10),
);

warnings.forEach((w) => console.warn(`warn  ${w}`));
errors.forEach((e) => console.error(`error ${e}`));
console.log(errors.length ? `validate-data: ${errors.length} error(s)` : "validate-data: ok");
process.exit(errors.length ? 1 : 0);
