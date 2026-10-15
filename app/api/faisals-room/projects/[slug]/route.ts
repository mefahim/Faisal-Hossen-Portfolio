import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { requireOwner, UnauthorizedError } from "@/lib/server/auth";
import {
  getAdminProject,
  saveProjectDraft,
  setProjectHomepage,
  setProjectPosition,
  setProjectStatus,
} from "@/lib/server/content/repository";
import { correlationId, readJsonBody, RequestBodyError, safeErrorMessage, sameOrigin } from "@/lib/server/security";
import { z } from "zod";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" } as const;

const patchSchema = z.object({
  action: z.enum(["save_draft", "unpublish", "archive", "restore", "homepage", "position"]),
  draft: z.record(z.string(), z.unknown()).optional(),
  showOnHomepage: z.boolean().optional(),
  homepagePosition: z.number().int().min(0).max(1000).optional(),
  position: z.number().int().min(0).max(1000).optional(),
});

type Params = { params: Promise<{ slug: string }> };

/**
 * Dynamic Projects CMS — get a single project with its draft (owner-only).
 */
export async function GET(_request: Request, { params }: Params) {
  try {
    await requireOwner();
    const { slug } = await params;
    const project = await getAdminProject(slug);
    if (!project) {
      return NextResponse.json({ error: "Project not found." }, { status: 404, headers: noStore });
    }
    return NextResponse.json({ project }, { headers: noStore });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: noStore });
    }
    return NextResponse.json({ error: safeErrorMessage(error) }, { status: 503, headers: noStore });
  }
}

/**
 * Dynamic Projects CMS — mutate a project (owner-only).
 * Actions: save_draft, unpublish (→draft), archive, restore (→draft),
 * homepage (flags), position. Publishing uses /api/faisals-room/publish
 * so revisions and media linking stay consistent.
 */
export async function PATCH(request: Request, { params }: Params) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403, headers: noStore });
  }
  const requestId = correlationId(request);
  try {
    const owner = await requireOwner();
    const { slug } = await params;
    const body = patchSchema.safeParse(await readJsonBody(request, 220_000));
    if (!body.success) {
      return NextResponse.json({ error: "Invalid request." }, { status: 400, headers: noStore });
    }
    const { action } = body.data;
    switch (action) {
      case "save_draft":
        await saveProjectDraft(slug, body.data.draft ?? {}, owner.userId, requestId);
        break;
      case "unpublish":
        await setProjectStatus(slug, "draft", owner.userId, requestId);
        break;
      case "archive":
        await setProjectStatus(slug, "archived", owner.userId, requestId);
        break;
      case "restore":
        await setProjectStatus(slug, "draft", owner.userId, requestId);
        break;
      case "homepage":
        await setProjectHomepage(slug, body.data.showOnHomepage ?? false, body.data.homepagePosition ?? 0, owner.userId);
        break;
      case "position":
        await setProjectPosition(slug, body.data.position ?? 0, owner.userId);
        break;
    }
    const project = await getAdminProject(slug);
    // Status, homepage, and position changes affect public pages immediately.
    revalidatePath("/");
    revalidatePath("/work");
    revalidatePath(`/work/${slug}`);
    revalidatePath("/sitemap.xml");
    return NextResponse.json({ project }, { headers: noStore });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: noStore });
    }
    if (error instanceof RequestBodyError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: noStore });
    }
    console.error(`[${requestId}] Project update failed: ${safeErrorMessage(error)}`);
    return NextResponse.json({ error: error instanceof Error ? error.message : safeErrorMessage(error), requestId }, { status: 400, headers: noStore });
  }
}
