import { NextResponse } from "next/server";
import { requireOwner, UnauthorizedError } from "@/lib/server/auth";
import { createProject, listAdminProjects } from "@/lib/server/content/repository";
import { correlationId, readJsonBody, RequestBodyError, safeErrorMessage, sameOrigin } from "@/lib/server/security";
import { z } from "zod";

export const runtime = "nodejs";
const noStore = { "Cache-Control": "private, no-store" } as const;

const createSchema = z.object({ title: z.string().trim().min(1).max(180) });

/**
 * Dynamic Projects CMS — list all projects for the dashboard (owner-only).
 */
export async function GET() {
  try {
    await requireOwner();
    const projects = await listAdminProjects();
    return NextResponse.json({ projects }, { headers: noStore });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: noStore });
    }
    return NextResponse.json({ error: safeErrorMessage(error) }, { status: 503, headers: noStore });
  }
}

/**
 * Dynamic Projects CMS — create a new draft project (owner-only).
 * Generates a unique slug from the title. Publish via /api/faisals-room/publish.
 */
export async function POST(request: Request) {
  if (!sameOrigin(request)) {
    return NextResponse.json({ error: "Request origin could not be verified." }, { status: 403, headers: noStore });
  }
  const requestId = correlationId(request);
  try {
    const owner = await requireOwner();
    const body = createSchema.safeParse(await readJsonBody(request, 4_000));
    if (!body.success) {
      return NextResponse.json({ error: "A project title is required." }, { status: 400, headers: noStore });
    }
    const project = await createProject(body.data.title, owner.userId, requestId);
    return NextResponse.json({ project }, { status: 201, headers: noStore });
  } catch (error) {
    if (error instanceof UnauthorizedError) {
      return NextResponse.json({ error: "Authentication required." }, { status: 401, headers: noStore });
    }
    if (error instanceof RequestBodyError) {
      return NextResponse.json({ error: error.message }, { status: error.status, headers: noStore });
    }
    console.error(`[${requestId}] Project creation failed: ${safeErrorMessage(error)}`);
    return NextResponse.json({ error: error instanceof Error ? error.message : safeErrorMessage(error), requestId }, { status: 400, headers: noStore });
  }
}
