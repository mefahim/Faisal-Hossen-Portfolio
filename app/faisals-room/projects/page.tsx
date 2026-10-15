import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/server/auth";
import { ProjectsManager } from "./ProjectsManager";

/**
 * Dynamic Projects CMS — dashboard project management.
 * List, search, filter, create, and manage publication state.
 */
export default async function ProjectsPage() {
  let owner;
  try {
    owner = await getOwnerSession();
  } catch {
    redirect("/faisals-room/login");
  }
  if (!owner) redirect("/faisals-room/login");

  return (
    <>
      <div className="room-page-heading">
        <div>
          <p className="room-eyebrow">Content / Faisal&apos;s Room</p>
          <h1>Projects</h1>
          <p>
            Create, edit, preview, and publish portfolio projects. Only published
            projects appear on the public site; drafts and archived projects stay private.
          </p>
        </div>
        <span className="room-published-badge"><span aria-hidden="true" />Private workspace</span>
      </div>
      <ProjectsManager />
    </>
  );
}
