import type {
  OpeningHoursInfo,
  OpeningHoursPeriod,
  OpeningStatusResult,
} from "./types";

export const CLOSING_SOON_THRESHOLD_MINUTES = 45;

const JST_OFFSET_MS = 9 * 60 * 60 * 1000;
const MINUTES_PER_DAY = 24 * 60;
const MINUTES_PER_WEEK = 7 * MINUTES_PER_DAY;

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

/**
 * Date を JST (UTC+9) の "HH:MM" 文字列にフォーマットする。
 */
export function formatJstTime(date: Date): string {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  return `${pad2(jst.getUTCHours())}:${pad2(jst.getUTCMinutes())}`;
}

function getJstWeekMinute(date: Date): number {
  const jst = new Date(date.getTime() + JST_OFFSET_MS);
  const day = jst.getUTCDay();
  const hour = jst.getUTCHours();
  const minute = jst.getUTCMinutes();
  return day * MINUTES_PER_DAY + hour * 60 + minute;
}

function findMinutesUntilCloseFromPeriods(
  periods: OpeningHoursPeriod[],
  now: Date
): { minutesUntilClose: number | null; nextCloseTimeJst: string | null } | null {
  if (!periods.length) return null;

  // 24時間営業（open のみで close なし）
  if (
    periods.length === 1 &&
    periods[0].open.day === 0 &&
    periods[0].open.hour === 0 &&
    periods[0].open.minute === 0 &&
    !periods[0].close
  ) {
    return { minutesUntilClose: null, nextCloseTimeJst: null };
  }

  const nowMin = getJstWeekMinute(now);

  for (const period of periods) {
    if (!period.open) continue;
    const openMin =
      period.open.day * MINUTES_PER_DAY +
      period.open.hour * 60 +
      period.open.minute;

    if (!period.close) {
      return { minutesUntilClose: null, nextCloseTimeJst: null };
    }

    const closeMinRaw =
      period.close.day * MINUTES_PER_DAY +
      period.close.hour * 60 +
      period.close.minute;

    // 週またぎ・日またぎを正規化
    const span =
      closeMinRaw > openMin
        ? closeMinRaw - openMin
        : closeMinRaw + MINUTES_PER_WEEK - openMin;

    const elapsed =
      nowMin >= openMin ? nowMin - openMin : nowMin + MINUTES_PER_WEEK - openMin;

    if (elapsed >= 0 && elapsed < span) {
      const remaining = span - elapsed;
      const nextCloseTimeJst = `${pad2(period.close.hour)}:${pad2(
        period.close.minute
      )}`;
      return {
        minutesUntilClose: remaining,
        nextCloseTimeJst,
      };
    }
  }

  return null;
}

/**
 * currentOpeningHours の openNow / nextCloseTime / periods から
 * 現在時刻（JST）基準の営業ステータス（OPEN / CLOSING_SOON / CLOSED / UNKNOWN）を算出する純粋関数。
 */
export function evaluateOpeningStatus(
  openingHours: OpeningHoursInfo | null | undefined,
  now: Date = new Date()
): OpeningStatusResult {
  if (!openingHours) {
    return {
      status: "UNKNOWN",
      minutesUntilClose: null,
      nextCloseTimeJst: null,
    };
  }

  const hasAnySignal =
    openingHours.openNow !== null ||
    Boolean(openingHours.nextCloseTime) ||
    (openingHours.periods && openingHours.periods.length > 0);

  if (!hasAnySignal) {
    return {
      status: "UNKNOWN",
      minutesUntilClose: null,
      nextCloseTimeJst: null,
    };
  }

  if (openingHours.openNow === false) {
    return {
      status: "CLOSED",
      minutesUntilClose: null,
      nextCloseTimeJst: null,
    };
  }

  // 1. nextCloseTime（ISO 8601）があれば最優先で正確な残り分数を算出
  if (openingHours.nextCloseTime) {
    const closeDate = new Date(openingHours.nextCloseTime);
    if (!Number.isNaN(closeDate.getTime())) {
      const diffMs = closeDate.getTime() - now.getTime();
      const minutesUntilClose = Math.floor(diffMs / 60_000);
      const nextCloseTimeJst = formatJstTime(closeDate);

      if (minutesUntilClose <= 0) {
        return {
          status: "CLOSED",
          minutesUntilClose: 0,
          nextCloseTimeJst,
        };
      }

      if (minutesUntilClose <= CLOSING_SOON_THRESHOLD_MINUTES) {
        return {
          status: "CLOSING_SOON",
          minutesUntilClose,
          nextCloseTimeJst,
        };
      }

      return {
        status: "OPEN",
        minutesUntilClose,
        nextCloseTimeJst,
      };
    }
  }

  // 2. nextCloseTime が無い場合は periods（JST基準）から現在営業枠の終了時刻を判定
  if (openingHours.periods && openingHours.periods.length > 0) {
    const periodMatch = findMinutesUntilCloseFromPeriods(
      openingHours.periods,
      now
    );
    if (periodMatch) {
      if (
        periodMatch.minutesUntilClose !== null &&
        periodMatch.minutesUntilClose <= CLOSING_SOON_THRESHOLD_MINUTES
      ) {
        return {
          status: "CLOSING_SOON",
          minutesUntilClose: periodMatch.minutesUntilClose,
          nextCloseTimeJst: periodMatch.nextCloseTimeJst,
        };
      }
      return {
        status: "OPEN",
        minutesUntilClose: periodMatch.minutesUntilClose,
        nextCloseTimeJst: periodMatch.nextCloseTimeJst,
      };
    }

    // periods があり、どの枠にも入っていない場合（openNow が未指定なら CLOSED）
    if (openingHours.openNow === null) {
      return {
        status: "CLOSED",
        minutesUntilClose: null,
        nextCloseTimeJst: null,
      };
    }
  }

  // 3. openNow === true だが終了時刻情報が取得できなかった場合
  if (openingHours.openNow === true) {
    return {
      status: "OPEN",
      minutesUntilClose: null,
      nextCloseTimeJst: null,
    };
  }

  return {
    status: "UNKNOWN",
    minutesUntilClose: null,
    nextCloseTimeJst: null,
  };
}
