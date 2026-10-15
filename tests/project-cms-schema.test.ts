import test from "node:test";
import assert from "node:assert/strict";
import { projectCmsSchema, projectSchema } from "../lib/server/content/repository";
import { projects as fileProjects } from "../content/projects";

const baseProject = {
  slug: "test-project",
  number: "04",
  title: "Test Project",
  type: "Web Development",
  category: "Business",
  summary: "A summary.",
  role: "Developer",
  focus: ["a"],
  challengeLabel: "The problem",
  challenge: "A challenge.",
  solutionLabel: "The solution",
  solutions: ["Did x"],
  approachLabel: "Approach",
  approach: "An approach.",
  experienceChange: "Changed.",
  technology: ["WordPress"],
  image: "/assets/projects/test.png",
  imageAlt: "Test image alt text",
};

// --- backward compatibility ---

test("existing file projects still validate against base and CMS schemas", () => {
  for (const project of fileProjects) {
    assert.equal(projectSchema.safeParse(project).success, true, `base: ${project.slug}`);
    assert.equal(projectCmsSchema.safeParse(project).success, true, `cms: ${project.slug}`);
  }
});

// --- CMS schema ---

test("projectCmsSchema accepts all optional CMS fields", () => {
  const result = projectCmsSchema.safeParse({
    ...baseProject,
    shortDescription: "Short.",
    tags: ["a", "b"],
    year: "2026",
    clientName: "Client",
    featured: true,
    goals: ["Goal 1"],
    processSteps: [{ title: "Research", description: "Did research." }],
    metrics: [{ label: "Speed", value: "2x", unit: "faster" }],
    testimonials: [{ quote: "Great work.", author: "Jane" }],
    gallery: [{ image: "/assets/projects/g1.png", alt: "Gallery image" }],
    githubUrl: "https://github.com/mefahim/repo",
    metaTitle: "Meta",
  });
  assert.equal(result.success, true);
});

test("projectCmsSchema rejects invalid values", () => {
  // Bad slug
  assert.equal(projectCmsSchema.safeParse({ ...baseProject, slug: "Bad Slug!" }).success, false);
  // Non-https external URL
  assert.equal(projectCmsSchema.safeParse({ ...baseProject, externalUrl: "http://example.com" }).success, false);
  // Invalid image reference
  assert.equal(projectCmsSchema.safeParse({ ...baseProject, image: "../../../etc/passwd" }).success, false);
  // Missing title
  assert.equal(projectCmsSchema.safeParse({ ...baseProject, title: "" }).success, false);
});

test("projectCmsSchema accepts media: image references", () => {
  const uuid = "123e4567-e89b-12d3-a456-426614174000";
  const result = projectCmsSchema.safeParse({ ...baseProject, image: `media:${uuid}` });
  assert.equal(result.success, true);
});

test("projectCmsSchema caps repeatable groups", () => {
  const many = Array.from({ length: 50 }, (_, i) => `solution ${i}`);
  assert.equal(projectCmsSchema.safeParse({ ...baseProject, solutions: many }).success, false);
});
