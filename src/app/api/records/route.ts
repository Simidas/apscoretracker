import type { NextRequest } from "next/server";

import {
  ApiError,
  apiErrorResponse,
  assertNumber,
  assertString,
  jsonResponse,
  optionalNumberRecord,
  readJsonObject,
} from "@/lib/v2/api";
import { getOrCreateCurrentUser, requireUserId } from "@/lib/v2/auth";
import { createRecord, listRecords } from "@/lib/v2/records";

export async function GET(request: NextRequest) {
  try {
    const userId = await requireUserId();
    const subjectId = request.nextUrl.searchParams.get("subjectId") ?? undefined;
    const records = await listRecords(userId, subjectId);

    return jsonResponse({ records });
  } catch (error) {
    return apiErrorResponse(error);
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await getOrCreateCurrentUser();
    const payload = await readJsonObject(request);
    const subjectId = assertString(payload.subjectId, "subjectId");
    const mcqScore = assertNumber(payload.mcqScore, "mcqScore");
    const frqScore = assertNumber(payload.frqScore, "frqScore");
    const date = payload.date;
    if (date !== undefined && (typeof date !== "string" || !Number.isFinite(Date.parse(date)))) {
      throw new ApiError(400, "INVALID_INPUT", "Enter a valid practice test date.");
    }
    const record = await createRecord(user, {
      subjectId,
      date,
      mcqScore,
      frqScore,
      topicScores: optionalNumberRecord(payload.topicScores, "topicScores"),
      notes: typeof payload.notes === "string" ? payload.notes : undefined,
    });

    return jsonResponse({ record }, { status: 201 });
  } catch (error) {
    return apiErrorResponse(error);
  }
}
