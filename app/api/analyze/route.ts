import { NextRequest, NextResponse } from "next/server";
import { analyzeRepository, analyzeRepositoryWithAccess, mapAnalysisError } from "@/lib/analysis/service";
import { AnalyzeRepoRequestSchema, AnalyzeRepoResponseSchema } from "@/lib/analysis/schema";

export const runtime = "nodejs";

async function createAnalysisResponse(repo: string, githubToken?: string) {
  const analysis = githubToken ? await analyzeRepositoryWithAccess(repo, { githubToken }) : await analyzeRepository(repo);
  return NextResponse.json(AnalyzeRepoResponseSchema.parse({ data: analysis }));
}

export async function GET(request: NextRequest) {
  const repo = request.nextUrl.searchParams.get("repo");

  try {
    return await createAnalysisResponse(repo ?? "");
  } catch (error) {
    const { status, body } = mapAnalysisError(error);
    return NextResponse.json(body, { status });
  }
}

export async function POST(request: NextRequest) {
  try {
    const payload = AnalyzeRepoRequestSchema.parse(await request.json());
    return await createAnalysisResponse(payload.repo, payload.githubToken);
  } catch (error) {
    const { status, body } = mapAnalysisError(error);
    return NextResponse.json(body, { status });
  }
}
