import type { PlanLimits, SubscriptionTier } from "@/lib/v2/types";

export const FREE_RECORDS_PER_SUBJECT = 10;
export const FREE_SUBJECT_LIMIT = 5;

export function getPlanLimits(tier: SubscriptionTier): PlanLimits {
  if (tier === "pro") {
    return {
      subjects: null,
      recordsPerSubject: null,
      csvExport: true,
      advancedReport: true,
    };
  }

  return {
    subjects: FREE_SUBJECT_LIMIT,
    recordsPerSubject: FREE_RECORDS_PER_SUBJECT,
    csvExport: false,
    advancedReport: false,
  };
}

export function getTierFromStatus(
  tier: SubscriptionTier,
  status: string | null | undefined
): SubscriptionTier {
  if (
    tier === "pro" &&
    ["active", "trialing", "past_due"].includes(status ?? "")
  ) {
    return "pro";
  }

  return "free";
}
