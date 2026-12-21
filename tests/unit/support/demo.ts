import { buildAuthzContext, type Assurance } from "@/core/authorization";
import { LITORAL, NUVEM } from "@/demo/fixtures/organizations";
import { BIANCA, MARINA, OTHER_MEMBERS, PAULO, RAFAEL } from "@/demo/fixtures/profiles";
import { demoId } from "@/demo/fixtures/ids";
import { buildSeed } from "@/demo/seed";
import type { DemoDatabase } from "@/demo/schema";

export const ORG = { nuvem: demoId("organization", NUVEM, 1), litoral: demoId("organization", LITORAL, 1) };
export const USER = { marina: MARINA.id, rafael: RAFAEL.id, bianca: BIANCA.id, paulo: PAULO.id, roberta: OTHER_MEMBERS.roberta.id, larissa: OTHER_MEMBERS.larissa.id };

export const NOW = new Date("2026-12-20T12:00:00.000Z");

export function ctxFor(db: DemoDatabase, user: keyof typeof USER, org: keyof typeof ORG = "nuvem", assurance: Assurance = "demo") {
  const ctx = buildAuthzContext(db, ORG[org], USER[user], assurance, NOW);
  if (!ctx) throw new Error(`${user} não é membro de ${org}`);
  return ctx;
}

export function person(db: DemoDatabase, fullName: string, org: keyof typeof ORG = "nuvem") {
  const p = db.org_people.find((x) => x.full_name === fullName && x.organization_id === ORG[org]);
  if (!p) throw new Error(`Pessoa não encontrada: ${fullName}`);
  return p;
}

export const freshDb = () => buildSeed(NOW);
