import { ValidationError } from "../errors";

export interface CampaignFinancialsResult {
  campaignFundMinor: number;
  platformFeePercentage: number;
  platformFeeMinor: number;
  editorRewardPoolMinor: number;
  editorSlots: number;
  maximumEditorEarningMinor: number;
}

export interface EditorEarningResult {
  verifiedViews: number;
  calculatedEarningMinor: number;
  maximumEditorEarningMinor: number;
  finalEarningMinor: number;
  capped: boolean;
}

export const earningsCalculationService = {
  /**
   * Authoritative calculation of campaign financial pool and editor slot caps.
   *
   * Business Rules (MVP Manual UPI Payouts):
   * 1. The entered fund forms 100% of the editor reward pool.
   * 2. Platform fee (+15% by default) is added on top for the pre-publish total.
   * 3. Maximum editor earning is the editor reward pool divided equally across editor slots.
   * 4. Uses integer minor units (paise) with deterministic Math.floor rounding.
   */
  calculateCampaignFinancials(params: {
    campaignFundMinor: number;
    platformFeePercentage?: number;
    editorSlots: number;
  }): CampaignFinancialsResult {
    const { campaignFundMinor: editorBudgetMinor, editorSlots } = params;
    const platformFeePercentage = params.platformFeePercentage ?? 15;

    if (!Number.isInteger(editorBudgetMinor) || editorBudgetMinor <= 0) {
      throw new ValidationError("Campaign fund must be a positive integer in minor units");
    }
    if (!Number.isInteger(editorSlots) || editorSlots <= 0) {
      throw new ValidationError("Editor slots must be a positive integer greater than or equal to 1");
    }
    if (typeof platformFeePercentage !== "number" || platformFeePercentage < 0 || platformFeePercentage >= 100) {
      throw new ValidationError("Platform fee percentage must be between 0 and 99");
    }

    // Step 1: 100% of entered budget goes to the editor reward pool
    const editorRewardPoolMinor = editorBudgetMinor;

    // Step 2: Add +15% platform fee on top
    const platformFeeMinor = Math.floor((editorBudgetMinor * platformFeePercentage) / 100);

    // Step 3: Total campaign cost shown during publish setup
    const campaignFundMinor = editorBudgetMinor + platformFeeMinor;

    // Step 4: Maximum earning per editor slot
    const maximumEditorEarningMinor = Math.floor(editorRewardPoolMinor / editorSlots);

    return {
      campaignFundMinor,
      platformFeePercentage,
      platformFeeMinor,
      editorRewardPoolMinor,
      editorSlots,
      maximumEditorEarningMinor,
    };
  },

  /**
   * Authoritative calculation of an editor's verified view-based earnings.
   *
   * Formula:
   * calculatedEarning = Math.floor((verifiedViews / 1000) * earningPer1000ViewsMinor)
   * finalEditorEarning = Math.min(calculatedEarning, maximumEditorEarningMinor)
   *
   * If calculatedEarning exceeds or reaches maximumEditorEarningMinor, capped is true.
   */
  calculateEditorEarning(params: {
    verifiedViews: number;
    earningPer1000ViewsMinor: number;
    maximumEditorEarningMinor: number;
  }): EditorEarningResult {
    const { verifiedViews, earningPer1000ViewsMinor, maximumEditorEarningMinor } = params;

    if (!Number.isFinite(verifiedViews) || verifiedViews < 0) {
      throw new ValidationError("Verified views must be a non-negative number");
    }
    if (!Number.isInteger(earningPer1000ViewsMinor) || earningPer1000ViewsMinor < 0) {
      throw new ValidationError("Earning rate per 1,000 views must be a non-negative integer in minor units");
    }
    if (!Number.isInteger(maximumEditorEarningMinor) || maximumEditorEarningMinor < 0) {
      throw new ValidationError("Maximum editor earning must be a non-negative integer in minor units");
    }

    // Deterministic integer floor rounding: (verifiedViews / 1000) * rate
    const calculatedEarningMinor = Math.floor((verifiedViews / 1000) * earningPer1000ViewsMinor);
    const finalEarningMinor = Math.min(calculatedEarningMinor, maximumEditorEarningMinor);
    const capped = calculatedEarningMinor >= maximumEditorEarningMinor && maximumEditorEarningMinor > 0;

    return {
      verifiedViews,
      calculatedEarningMinor,
      maximumEditorEarningMinor,
      finalEarningMinor,
      capped,
    };
  },
};
