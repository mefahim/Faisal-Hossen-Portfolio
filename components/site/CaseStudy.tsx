import Image from "next/image";
import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Briefcase, Building2, Calendar, Check, Clock, Cpu, Layers, MapPin, Shapes, type LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import type { CmsProject } from "@/content/projects";
import { optimizedImageSrc } from "@/lib/images";
import { hasContent, safeExternalUrl, sectionHasContent, validItems } from "@/lib/project-render";
import { CaseStudyNav, type CaseStudyNavItem } from "./CaseStudyNav";
import { ReadingProgress } from "./ReadingProgress";
import { Reveal } from "./Reveal";

type CaseStudyProps = {
  project: CmsProject;
  nextProject?: CmsProject;
  prevProject?: CmsProject;
};

/* Case-study meta card: one fact per card — icon + label + value.
   Words are never rewritten here; Role is only split on its existing
   " · " separators into stacked lines, Technology/Services into chips. */
function MetaCard({ index, label, icon: Icon, wide, children }: { index: string; label: string; icon: LucideIcon; wide?: boolean; children: ReactNode }) {
  return (
    <div className={`meta-card${wide ? " meta-card--wide" : ""}`}>
      <div className="meta-card-head">
        <span className="meta-card-icon" aria-hidden="true"><Icon size={16} /></span>
        <span className="meta-label">{label}</span>
        <span className="meta-card-index" aria-hidden="true">{index}</span>
      </div>
      {children}
    </div>
  );
}

export function CaseStudy({ project, nextProject, prevProject }: CaseStudyProps) {
  const liveUrl = safeExternalUrl(project.externalUrl);
  const githubUrl = safeExternalUrl(project.githubUrl);
  const solutions = validItems(project.solutions);
  const technologies = validItems(project.technology);
  const focus = validItems(project.focus);

  // CMS extension sections — each renders only with real content.
  const showOverview = sectionHasContent(project.overviewHeading, project.overviewText, project.goals, project.targetAudience, project.introduction);
  const showChallengeExtra = sectionHasContent(project.challengeItems, project.painPoints);
  const showSolutionExtra = sectionHasContent(project.solutionOverview, project.keyDecisions);
  const processSteps = validItems(project.processSteps);
  const showProcess = processSteps.length > 0;
  const metrics = validItems(project.metrics);
  const testimonials = validItems(project.testimonials);
  const showResults = sectionHasContent(project.resultsHeading, project.resultsSummary, metrics, testimonials);
  const gallery = validItems(project.gallery);
  const showGallery = gallery.length > 0;
  const heroImage = hasContent(project.heroImage) ? project.heroImage! : project.image;
  const heroAlt = hasContent(project.heroImageAlt) ? project.heroImageAlt! : project.imageAlt;
  const hasOutcome = showResults || hasContent(project.experienceChange);
  const navItems: CaseStudyNavItem[] = [
    { id: "case-challenge", label: "Challenge" },
    { id: "case-solution", label: "Implemented" },
    { id: "case-approach", label: "Approach" },
    ...(hasOutcome ? [{ id: showResults ? "case-results" : "case-change", label: "Outcome" }] : []),
  ];

  return (
    <main id="main-content" className="case-study-page">
      <ReadingProgress />
      <section className="section-shell case-study-hero">
        <Link className="back-link" href="/work"><ArrowLeft aria-hidden="true" size={16} /> Back to selected work</Link>
        <div className="case-study-heading">
          <div>
            <p className="eyebrow">Project {project.number} / {project.category}</p>
            <h1>{project.title}</h1>
          </div>
          <p className="case-study-intro">{project.summary}</p>
        </div>
        <div className="case-study-meta" aria-label={`${project.title} project details`}>
          {hasContent(project.type) && (
            <MetaCard index="01" label="Type" icon={Shapes}>
              <p className="meta-card-value">{project.type}</p>
            </MetaCard>
          )}
          {hasContent(project.role) && (
            <MetaCard index="02" label="Role" icon={Briefcase}>
              <ul className="meta-role-list">
                {project.role.split(" · ").map((part) => (
                  <li key={part}>{part}</li>
                ))}
              </ul>
            </MetaCard>
          )}
          {technologies.length > 0 && (
            <MetaCard index="03" label="Technology" icon={Cpu} wide>
              <ul className="meta-chip-list">
                {technologies.map((tech) => (
                  <li className="meta-chip" key={tech}>{tech}</li>
                ))}
              </ul>
            </MetaCard>
          )}
          {hasContent(project.clientName ?? "") && (
            <MetaCard index="04" label="Client" icon={Building2}>
              <p className="meta-card-value">{project.clientName}</p>
            </MetaCard>
          )}
          {hasContent(project.year ?? "") && (
            <MetaCard index="05" label="Year" icon={Calendar}>
              <p className="meta-card-value">{project.year}</p>
            </MetaCard>
          )}
          {hasContent(project.duration ?? "") && (
            <MetaCard index="06" label="Duration" icon={Clock}>
              <p className="meta-card-value">{project.duration}</p>
            </MetaCard>
          )}
          {hasContent(project.location ?? "") && (
            <MetaCard index="07" label="Location" icon={MapPin}>
              <p className="meta-card-value">{project.location}</p>
            </MetaCard>
          )}
          {validItems(project.services).length > 0 && (
            <MetaCard index="08" label="Services" icon={Layers} wide>
              <ul className="meta-chip-list">
                {validItems(project.services).map((service) => (
                  <li className="meta-chip" key={service}>{service}</li>
                ))}
              </ul>
            </MetaCard>
          )}
        </div>
        {hasContent(heroImage) && (
          <div className="case-study-visual">
            <Image src={optimizedImageSrc(heroImage) ?? heroImage} alt={heroAlt || project.title} fill priority quality={82} sizes="(max-width: 800px) 100vw, 1240px" />
          </div>
        )}
        {liveUrl ? (
          <a className="external-project-link" href={liveUrl} target="_blank" rel="noreferrer">
            <span>{hasContent(project.externalLabel) ? project.externalLabel : "Visit live website"}</span><ArrowUpRight aria-hidden="true" size={16} />
          </a>
        ) : (
          <p className="verified-note"><span className="status-dot" aria-hidden="true" /> No public live URL was supplied for this project.</p>
        )}
        {githubUrl && (
          <a className="external-project-link" href={githubUrl} target="_blank" rel="noreferrer">
            <span>View source on GitHub</span><ArrowUpRight aria-hidden="true" size={16} />
          </a>
        )}
      </section>

      <CaseStudyNav items={navItems} />

      <section className="section-shell case-study-body" aria-label="Case study details">
        <div className="case-study-rail">
          <span className="eyebrow">The working note</span>
          <span className="rail-rule" aria-hidden="true" />
          <span className="rail-caption">A truthful account of the problem, choices, and delivered experience.</span>
        </div>
        <div className="case-study-content">
          {showOverview && (
            <Reveal><section className="case-study-section" aria-labelledby="overview-title">
              <p className="eyebrow">Overview{hasContent(project.overviewHeading) ? ` / ${project.overviewHeading}` : ""}</p>
              {hasContent(project.overviewHeading) && <h2 id="overview-title">{project.overviewHeading}</h2>}
              {hasContent(project.introduction) && <p>{project.introduction}</p>}
              {hasContent(project.overviewText) && <p>{project.overviewText}</p>}
              {validItems(project.goals).length > 0 && (
                <ul className="solution-list">
                  {validItems(project.goals).map((goal) => (
                    <li key={goal}><Check aria-hidden="true" size={16} /><span>{goal}</span></li>
                  ))}
                </ul>
              )}
              {hasContent(project.targetAudience) && <p><strong>Audience:</strong> {project.targetAudience}</p>}
            </section></Reveal>
          )}

          <Reveal><section className="case-study-section" id="case-challenge" aria-labelledby="challenge-title">
            <p className="eyebrow">01 / {project.challengeLabel}</p>
            <h2 id="challenge-title">The question was how to make the next step clearer.</h2>
            <p>{project.challenge}</p>
            {validItems(project.challengeItems).length > 0 && (
              <ul className="solution-list">
                {validItems(project.challengeItems).map((item) => (
                  <li key={item}><Check aria-hidden="true" size={16} /><span>{item}</span></li>
                ))}
              </ul>
            )}
            {validItems(project.painPoints).length > 0 && (
              <p><strong>Pain points:</strong> {validItems(project.painPoints).join("; ")}</p>
            )}
          </section></Reveal>

          <Reveal><section className="case-study-section case-study-solution" id="case-solution" aria-labelledby="solution-title">
            <div>
              <p className="eyebrow">02 / {project.solutionLabel}</p>
              <h2 id="solution-title">The work made the experience easier to understand and use.</h2>
            </div>
            {hasContent(project.solutionOverview) && <p>{project.solutionOverview}</p>}
            {solutions.length > 0 && (
              <ul className="solution-list">
                {solutions.map((solution) => (
                  <li key={solution}><Check aria-hidden="true" size={16} /><span>{solution}</span></li>
                ))}
              </ul>
            )}
            {validItems(project.keyDecisions).length > 0 && (
              <ul className="solution-list">
                {validItems(project.keyDecisions).map((decision) => (
                  <li key={decision}><Check aria-hidden="true" size={16} /><span>{decision}</span></li>
                ))}
              </ul>
            )}
          </section></Reveal>

          <Reveal><section className="case-study-section case-study-approach" id="case-approach" aria-labelledby="approach-title">
            <p className="eyebrow">03 / {project.approachLabel}</p>
            <h2 id="approach-title">A system that holds the important details.</h2>
            <p>{project.approach}</p>
          </section></Reveal>

          {!showResults && !hasContent(project.experienceChange) && (
            <Reveal><section className="case-study-section" aria-labelledby="outcome-tbd-title">
              <p className="eyebrow">04 / Outcome</p>
              <h2 id="outcome-tbd-title">The outcome, once it is confirmed.</h2>
              <div className="outcome-tbd">
                <span className="tbd-tag">Metric — TBD</span>
                <p><strong>No numbers are published yet.</strong> A measurable result will appear here once it is confirmed with the client — nothing is invented or estimated.</p>
              </div>
              <div className="outcome-tbd">
                <span className="tbd-tag">Client quote — TBD</span>
                <p><strong>No quote is published yet.</strong> The client&apos;s own words will appear here only with their permission.</p>
              </div>
            </section></Reveal>
          )}

          {showProcess && (
            <Reveal><section className="case-study-section" aria-labelledby="process-title">
              <p className="eyebrow">Process</p>
              <h2 id="process-title">How the work unfolded.</h2>
              <ol className="solution-list">
                {[...processSteps].sort((a, b) => (a.position ?? 0) - (b.position ?? 0)).map((step) => (
                  <li key={step.title}>
                    <div><strong>{step.title}</strong></div>
                    <p>{step.description}</p>
                    {hasContent(step.image) && hasContent(step.imageAlt) && (
                      <Image src={step.image!} alt={step.imageAlt!} width={800} height={450} sizes="(max-width: 800px) 100vw, 800px" />
                    )}
                    {hasContent(step.caption) && <p><small>{step.caption}</small></p>}
                  </li>
                ))}
              </ol>
            </section></Reveal>
          )}

          {showResults && (
            <Reveal><section className="case-study-section" id="case-results" aria-labelledby="results-title">
              <p className="eyebrow">Results</p>
              {hasContent(project.resultsHeading) && <h2 id="results-title">{project.resultsHeading}</h2>}
              {hasContent(project.resultsSummary) && <p>{project.resultsSummary}</p>}
              {metrics.length > 0 && (
                <dl>
                  {metrics.map((metric) => (
                    <div key={metric.label}>
                      <dt>{metric.label}</dt>
                      <dd>{metric.value}{hasContent(metric.unit) ? ` ${metric.unit}` : ""}</dd>
                      {hasContent(metric.explanation) && <dd><small>{metric.explanation}</small></dd>}
                    </div>
                  ))}
                </dl>
              )}
              {testimonials.length > 0 && testimonials.map((t) => (
                <blockquote key={t.quote}>
                  <p>{t.quote}</p>
                  {(hasContent(t.author) || hasContent(t.role)) && (
                    <footer>{t.author}{hasContent(t.role) ? `, ${t.role}` : ""}</footer>
                  )}
                </blockquote>
              ))}
              {metrics.length === 0 && testimonials.length === 0 && (
                <div className="outcome-tbd">
                  <span className="tbd-tag">Metric &amp; client quote — TBD</span>
                  <p><strong>No numbers or quotes are published yet.</strong> A measurable result and the client&apos;s own words will appear here once confirmed with the client — nothing is invented or estimated.</p>
                </div>
              )}
            </section></Reveal>
          )}

          {showGallery && (
            <Reveal><section className="case-study-section" aria-labelledby="gallery-title">
              <p className="eyebrow">Gallery</p>
              <h2 id="gallery-title">Selected views.</h2>
              <div className="case-study-gallery">
                {gallery.map((item) => (
                  <figure key={item.image}>
                    <Image src={item.image} alt={item.alt} width={800} height={450} sizes="(max-width: 800px) 100vw, 800px" />
                    {hasContent(item.caption) && <figcaption>{item.caption}</figcaption>}
                  </figure>
                ))}
              </div>
            </section></Reveal>
          )}

          {hasContent(project.experienceChange) && (
            <Reveal><section className="case-study-change" id="case-change" aria-labelledby="change-title">
              <p className="eyebrow">04 / What changed in the experience</p>
              <h2 id="change-title">Less ambiguity. A more deliberate path through the work.</h2>
              <p>{project.experienceChange}</p>
            </section></Reveal>
          )}

          {focus.length > 0 && (
            <Reveal><section className="case-study-section" aria-label="Focus areas">
              <p className="eyebrow">Focus</p>
              <p>{focus.join(" · ")}</p>
            </section></Reveal>
          )}
        </div>
      </section>

      <section className="section-shell case-study-next" aria-label="Next project">
        <p className="eyebrow">Continue exploring</p>
        {nextProject ? (
          <Link className="next-project-link" href={`/work/${nextProject.slug}`}>
            <span><small>Next project / {nextProject.number}</small>{nextProject.title}</span>
            <ArrowRight aria-hidden="true" size={28} strokeWidth={1.3} />
          </Link>
        ) : prevProject ? (
          <Link className="next-project-link" href={`/work/${prevProject.slug}`}>
            <span><small>Previous project / {prevProject.number}</small>{prevProject.title}</span>
            <ArrowRight aria-hidden="true" size={28} strokeWidth={1.3} />
          </Link>
        ) : (
          <Link className="next-project-link" href="/work">
            <span><small>Back to the index</small>Selected work</span>
            <ArrowRight aria-hidden="true" size={28} strokeWidth={1.3} />
          </Link>
        )}
      </section>
    </main>
  );
}
