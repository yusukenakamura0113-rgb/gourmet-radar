import { describe, expect, it } from "vitest";
import { generateKoharuComment, type KoharuCommentInput } from "./koharuComment";

const BASE_INPUT: KoharuCommentInput = {
  scene: "standard",
  openingStatus: { status: "OPEN", minutesUntilClose: 120, nextCloseTimeJst: "16:00" },
  isLowSampleRisk: false,
  isMajorChain: false,
  bayesianScore: 4.15,
  userRatingCount: 60,
  distanceMeters: 420,
  priceLevel: "PRICE_LEVEL_MODERATE",
  payment: { cashOnly: false, acceptsCreditCards: true, acceptsNfc: true },
  parking: { hasParking: false, freeParking: false, paidParking: false },
  goodForChildren: null,
  reservable: null,
};

describe("generateKoharuComment", () => {
  it("prioritizes CLOSING_SOON warning with remaining minutes", () => {
    const comment = generateKoharuComment({
      ...BASE_INPUT,
      openingStatus: { status: "CLOSING_SOON", minutesUntilClose: 25, nextCloseTimeJst: "14:00" },
    });
    expect(comment).toContain("25分");
    expect(comment).toContain("中休み");
  });

  it("warns about low sample size risk", () => {
    const comment = generateKoharuComment({
      ...BASE_INPUT,
      isLowSampleRisk: true,
    });
    expect(comment).toContain("口コミまだ少なめ");
    expect(comment).toContain("食べログ");
  });

  it("warns about cash-only shops", () => {
    const comment = generateKoharuComment({
      ...BASE_INPUT,
      payment: { cashOnly: true, acceptsCreditCards: false, acceptsNfc: false },
    });
    expect(comment).toContain("現金のみ");
  });

  it("celebrates parking + child-friendly shops in family_car scene", () => {
    const comment = generateKoharuComment({
      ...BASE_INPUT,
      scene: "family_car",
      parking: { hasParking: true, freeParking: true, paidParking: false },
      goodForChildren: true,
    });
    expect(comment).toContain("駐車場");
    expect(comment).toContain("子連れ");
  });

  it("praises high-Bayesian high-review independent shops", () => {
    const comment = generateKoharuComment({
      ...BASE_INPUT,
      bayesianScore: 4.45,
      userRatingCount: 420,
    });
    expect(comment).toContain("鉄板");
  });

  it("uses natural Osaka dialect without Showa manzai cliches", () => {
    const comment = generateKoharuComment(BASE_INPUT);
    expect(comment.length).toBeGreaterThan(10);
    expect(comment).not.toMatch(/でおます|儲かりまっか|どないだっか/);
  });
});
