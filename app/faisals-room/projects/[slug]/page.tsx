import { redirect } from "next/navigation";
import { getOwnerSession } from "@/lib/server/auth";
import { ProjectEditor } from "./ProjectEditor";

type Props = { params: Promise<{ slug: string }> };

/**
 * Dynamic Projects CMS — project editor.
 */
export default async function ProjectEditorPage({ params }: Props) {
  let owner;
  try {
    owner = await getOwnerSession();
  } catch {
    redirect("/faisals-room/login");
  }
  if (!owner) redirect("/faisals-room/login");
  const { slug } = await params;

  return (
    <>
      <div className="room-page-heading">
        <div>
          <p className="room-eyebrow">Content / Projects</p>
          <h1>Edit project</h1>
          <p className="room-editor-help" style={{ margin: 0 }}>/{slug} — empty optional fields never appear on the public site.</p>
        </div>
        <span className="room-published-badge"><span aria-hidden="true" />Private workspace</span>
      </div>
      <ProjectEditor slug={slug} />
    </>
  );
}
