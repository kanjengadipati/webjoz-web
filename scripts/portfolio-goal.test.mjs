// portfolio-goal.test.mjs — wizard recommendation is advisory only and the
// generated header action has exactly one CTA/CV slot per portfolio goal.
import { test } from "node:test";
import assert from "node:assert/strict";
import { portfolioHeaderAction, cvDownloadUrl } from "../components/sections/header/portfolio-goal.ts";
import { recommendPortfolioGoal, portfolioPayload } from "../components/site-wizard/portfolio-goal.ts";

const token = (goal, entity = "individual") => ({ layout: { entity, portfolio_goal: goal } });
const header = (extra = {}) => ({ brand_name: "Andi", ...extra });
const details = {
  ownerRole: " Frontend Developer ",
  ownerExperience: " 5 tahun ",
  ownerSkills: [" React ", " TypeScript ", " UI Design ", "Django"],
  cvUrl: " https://cdn.example/cv.pdf ",
  cvLabel: " Unduh CV ",
  ownerGithub: " https://github.com/andi ",
  ownerLinkedIn: "",
};

test("description only recommends a chip — never a generated copy string", () => {
  assert.equal(recommendPortfolioGoal("Saya cari kerja sebagai frontend"), "hire");
  assert.equal(recommendPortfolioGoal("I accept freelance projects"), "clients");
  assert.equal(recommendPortfolioGoal("Cari kerja dan terima proyek"), "both");
  assert.equal(recommendPortfolioGoal("Saya jual kopi"), null);
  assert.equal(recommendPortfolioGoal("", "en"), null);
});

test("hire/both with a CV replace the header CTA with a download link", () => {
  for (const goal of ["hire", "both"]) {
    const action = portfolioHeaderAction(
      header({ cv_url: "https://res.cloudinary.com/demo/raw/upload/v1/cv.pdf", cv_label: "Unduh CV" }),
      token(goal),
      "id",
    );
    assert.equal(action.kind, "cv");
    assert.equal(action.href, "https://res.cloudinary.com/demo/raw/upload/v1/cv.pdf");
    assert.equal(action.label, "Unduh CV");
    assert.match(action.ariaLabel, /PDF/);
  }
});

test("hire and both without a CV use the neutral contact CTA", () => {
  const hire = portfolioHeaderAction(header(), token("hire"), "id");
  assert.equal(hire.kind, "contact");
  assert.equal(hire.label, "Hubungi Saya");
  assert.equal(hire.cvMissing, true);

  const both = portfolioHeaderAction(header(), token("both"), "en");
  assert.equal(both.kind, "contact");
  assert.equal(both.label, "Discuss a Project");
});

test("clients and non-personal sites never show the CV action", () => {
  const clients = portfolioHeaderAction(header({ cv_url: "https://cdn.example/cv.pdf" }), token("clients"), "id");
  assert.equal(clients.kind, "contact");
  assert.equal(clients.cvMissing, undefined);

  const organization = portfolioHeaderAction(header({ cv_url: "https://cdn.example/cv.pdf" }), token("hire", "organization"), "id");
  assert.equal(organization.kind, "contact");
});

test("cvDownloadUrl is idempotent and leaves non-Cloudinary URLs intact", () => {
  const url = "https://res.cloudinary.com/demo/image/upload/v1/cv.pdf";
  assert.match(cvDownloadUrl(url), /\/upload\/fl_attachment\//);
  assert.equal(cvDownloadUrl(cvDownloadUrl(url)), cvDownloadUrl(url));
  const raw = "https://res.cloudinary.com/demo/raw/upload/v1/cv.pdf";
  assert.equal(cvDownloadUrl(raw), raw);
  assert.equal(cvDownloadUrl("https://cdn.example/cv.pdf"), "https://cdn.example/cv.pdf");
});

test("wizard payload sends explicit owner facts in snake_case", () => {
  assert.deepEqual(portfolioPayload(details, "both"), {
    portfolio_goal: "both",
    cv_url: "https://cdn.example/cv.pdf",
    cv_label: "Unduh CV",
    owner_role: "Frontend Developer",
    owner_experience: "5 tahun",
    owner_skills: ["React", "TypeScript", "UI Design", "Django"],
    owner_projects: [],
    owner_github: "https://github.com/andi",
    owner_linkedin: "",
    owner_instagram: "",
    owner_portfolio_url: "",
  });
});
