import { describe, expect, it } from "vitest";
import { detectMajorChain } from "./chains";

describe("detectMajorChain", () => {
  it("detects major Japanese restaurant chains by store name", () => {
    expect(detectMajorChain("一蘭 渋谷店").isChain).toBe(true);
    expect(detectMajorChain("魚べい 渋谷道玄坂店").isChain).toBe(true);
    expect(detectMajorChain("サイゼリヤ 渋谷井の頭通り店").isChain).toBe(true);
    expect(detectMajorChain("スターバックス コーヒー 渋谷店").isChain).toBe(true);
    expect(detectMajorChain("鳥貴族 渋谷センター街店").isChain).toBe(true);
    expect(detectMajorChain("松屋 渋谷道玄坂店").isChain).toBe(true);
    expect(detectMajorChain("HUB 渋谷センター街店").isChain).toBe(true);
  });

  it("detects chain-like primary types such as family restaurants and fast food", () => {
    expect(detectMajorChain("どこかのレストラン", "ファミリー レストラン").isChain).toBe(true);
    expect(detectMajorChain("バーガーショップ", "ファストフード店").isChain).toBe(true);
  });

  it("does not misclassify independent restaurants with overlapping substrings", () => {
    expect(detectMajorChain("手打ち蕎麦 小松屋", "そば店").isChain).toBe(false);
    expect(detectMajorChain("中華そば 琥珀堂", "ラーメン店").isChain).toBe(false);
    expect(detectMajorChain("鮨 凛", "寿司店").isChain).toBe(false);
    expect(detectMajorChain("麺散", "和食店").isChain).toBe(false);
    expect(detectMajorChain("Gourmet Hub Bistro", "ビストロ").isChain).toBe(false);
  });
});
