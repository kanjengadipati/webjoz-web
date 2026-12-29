// Menggabungkan hasil baca CV ke konten situs. Murni: tidak menyimpan apa pun.
// Aturan: isian pemilik tidak pernah ditimpa, duplikat dilewati, dan contoh
// bawaan sistem di daftar yang menerima data baru dibuang.

import { isSampleItem } from "./sample-content.ts";
import { isExampleSkill } from "./example-skill.ts";

export interface CvDetail {
  experiences?: { period: string; title: string; company: string; description: string }[];
  education?: { school: string; degree: string; period: string }[];
  certifications?: { name: string; issuer: string; year: string }[];
  projects?: { title: string; description: string; year: string; url: string }[];
  skills?: string[];
}

export type CvGroup = "experiences" | "education" | "certifications" | "projects" | "skills";
export interface CvCandidate {
  id: string;
  group: CvGroup;
  label: string;
  value: any;
}
export interface CvUpdate {
  section: "about" | "works" | "skills";
  key: string;
  value: unknown;
}

const norm = (...parts: unknown[]) => parts.map((p) => String(p ?? "").trim().toLowerCase()).join("|");

/** Daftar milik pemilik: tanpa contoh bawaan sistem. */
function ownMilestones(content: any): any[] {
  if (content?.about?._example_fields?.includes("milestones")) return [];
  return (content?.about?.milestones ?? []).filter((m: any) => !isSampleItem("about.milestones", m));
}
function ownWorks(content: any): any[] {
  if (content?.works?._is_example) return [];
  return (content?.works?.items ?? []).filter((w: any) => !isSampleItem("works", w));
}
function ownGroups(content: any): any[] {
  if (content?.skills?._is_example) return [];
  // Skill contoh bukan milik pemilik: CV boleh menawarkannya lagi.
  return (content?.skills?.groups ?? [])
    .filter((g: any) => !isSampleItem("skills", g))
    .map((g: any) => ({ ...g, items: (g.items ?? []).filter((i: any) => !isExampleSkill(i)) }))
    .filter((g: any) => g.items.length > 0);
}

/** Isi CV yang belum ada di situs, siap dipilih pemilik. */
export function cvCandidates(content: any, detail: CvDetail): CvCandidate[] {
  const out: CvCandidate[] = [];
  const add = (group: CvGroup, existing: string[], values: any[], keyOf: (v: any) => string, labelOf: (v: any) => string) => {
    const seen = new Set(existing);
    values.forEach((value, i) => {
      const key = keyOf(value);
      if (seen.has(key)) return;
      seen.add(key);
      out.push({ id: `${group}-${i}`, group, value, label: labelOf(value) });
    });
  };
  const join = (...parts: string[]) => parts.filter(Boolean).join(" · ");

  add("experiences", ownMilestones(content).map((m) => norm(m.title, m.company)), detail.experiences ?? [],
    (e) => norm(e.title, e.company), (e) => join(e.title, e.company, e.period));
  add("education", (content?.about?.education ?? []).map((e: any) => norm(e.school, e.degree)), detail.education ?? [],
    (e) => norm(e.school, e.degree), (e) => join(e.school, e.degree, e.period));
  add("certifications", (content?.about?.certifications ?? []).map((c: any) => norm(c.name)), detail.certifications ?? [],
    (c) => norm(c.name), (c) => join(c.name, c.issuer, c.year));
  add("projects", ownWorks(content).map((w) => norm(w.title)), detail.projects ?? [],
    (p) => norm(p.title), (p) => join(p.title, p.year));
  add("skills", ownGroups(content).flatMap((g) => (g.items ?? []).map((i: any) => norm(i.label))), detail.skills ?? [],
    (s) => norm(s), (s) => s);
  return out;
}

/** Perubahan konten untuk item yang dipilih. */
export function cvUpdates(content: any, chosen: CvCandidate[], language: "id" | "en"): CvUpdate[] {
  const pick = (group: CvGroup) => chosen.filter((c) => c.group === group).map((c) => c.value);
  const updates: CvUpdate[] = [];
  const set = (section: CvUpdate["section"], key: string, value: unknown) => updates.push({ section, key, value });
  const isEN = language === "en";

  const experiences = pick("experiences");
  if (experiences.length) {
    set("about", "milestones", [
      ...ownMilestones(content),
      ...experiences.map((e) => ({ year: e.period, title: e.title || e.company, company: e.title ? e.company : "", description: e.description })),
    ]);
    const fields: string[] | undefined = content?.about?._example_fields;
    if (fields?.includes("milestones")) set("about", "_example_fields", fields.filter((f) => f !== "milestones"));
  }

  const education = pick("education");
  if (education.length) set("about", "education", [...(content?.about?.education ?? []), ...education]);

  const certifications = pick("certifications");
  if (certifications.length) set("about", "certifications", [...(content?.about?.certifications ?? []), ...certifications]);

  const projects = pick("projects");
  if (projects.length) {
    set("works", "items", [
      ...ownWorks(content),
      ...projects.map((p) => ({ title: p.title, description: p.description, year: p.year, project_url: p.url, category: "", image_url: "" })),
    ]);
    if (content?.works?._is_example) set("works", "_is_example", undefined);
    if (!content?.works?.title) set("works", "title", isEN ? "Projects" : "Proyek");
  }

  const skills = pick("skills");
  if (skills.length) {
    set("skills", "groups", [
      ...ownGroups(content),
      { name: isEN ? "Skills" : "Keahlian", items: skills.map((label) => ({ label, icon: null })) },
    ]);
    if (content?.skills?._is_example) set("skills", "_is_example", undefined);
  }
  return updates;
}
