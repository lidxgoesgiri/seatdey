// Server-side loader for data/*.json (PRD §7.2). Pages are static, so this runs at build time;
// the parsed dataset is then handed to client components, which run the engine offline.
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import {
  DemoProfilesFileSchema,
  FieldsFileSchema,
  InstitutionFileSchema,
  NationalFileSchema,
  type DemoProfile,
} from "@/contracts";
import type { Dataset } from "@/engine";
import { dataset as fixtureDataset, profile } from "@/engine/fixtures";

export type SiteData = Dataset & { demos: DemoProfile[] };

let cached: SiteData | undefined;

function fromFiles(): SiteData {
  const dir = join(process.cwd(), "data");
  // Git can check the data out with CRLF on Windows; the version (and old share links) must not depend on line endings.
  const raw = (path: string) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
  const instDir = join(dir, "institutions");
  const instFiles = existsSync(instDir) ? readdirSync(instDir).filter((f) => f.endsWith(".json")).sort() : [];
  const demoPath = join(dir, "demo-profiles.json");
  const texts = [raw(join(dir, "national.json")), raw(join(dir, "fields.json")), ...instFiles.map((f) => raw(join(instDir, f)))];
  if (existsSync(demoPath)) texts.push(raw(demoPath));

  return {
    // Any data change gives a new version, so old share links can say "requirements changed".
    dataVersion: createHash("sha256").update(texts.join("\n")).digest("hex").slice(0, 8),
    national: NationalFileSchema.parse(JSON.parse(texts[0])),
    fields: FieldsFileSchema.parse(JSON.parse(texts[1])),
    institutions: instFiles.map((f) => InstitutionFileSchema.parse(JSON.parse(raw(join(instDir, f))))),
    demos: existsSync(demoPath) ? DemoProfilesFileSchema.parse(JSON.parse(raw(demoPath))) : [],
  };
}

export function loadDataset(): SiteData {
  // shortcut: SEATDEY_FIXTURE=1 shows the synthetic test dataset while data/institutions is being entered; remove after Coverage closes.
  if (process.env.SEATDEY_FIXTURE === "1") return fixtureData();
  cached ??= fromFiles();
  return cached;
}

function fixtureData(): SiteData {
  return {
    ...fixtureDataset,
    demos: [
      { id: "fixture-no-physics", label: "Nursing · no Physics in UTME", expectedOutcome: "DOES_NOT_FIT", profile: profile({ combo: ["biology", "chemistry", "economics"], target: "testu-nursing" }) },
      { id: "fixture-awaiting", label: "Nursing · WAEC results pending", expectedOutcome: "AT_RISK", profile: profile({ combo: ["biology", "chemistry", "physics"], target: "testu-nursing", sittings: [], awaiting: ["english", "mathematics", "biology", "chemistry", "physics"] }) },
      { id: "fixture-fits", label: "Law · all minimums met", expectedOutcome: "FITS", profile: profile({ combo: ["literature-in-english", "government", "crs"], target: "testu-law", sittings: [{ english: "B3", "literature-in-english": "C4", mathematics: "C6", government: "B2", crs: "C5" }] }) },
      { id: "fixture-no-data", label: "Dentistry · not covered yet", expectedOutcome: "CANT_TELL", profile: profile({ combo: ["biology", "chemistry", "physics"], target: "testu-nodata" }) },
    ],
  };
}
