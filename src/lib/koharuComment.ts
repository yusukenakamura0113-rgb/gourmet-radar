import type {
  OpeningStatusResult,
  ParkingInfo,
  PaymentInfo,
  PriceLevel,
  SceneMode,
} from "./types";

export interface KoharuCommentInput {
  scene: SceneMode;
  openingStatus: OpeningStatusResult;
  isLowSampleRisk: boolean;
  isMajorChain: boolean;
  bayesianScore: number;
  userRatingCount: number;
  distanceMeters: number;
  priceLevel: PriceLevel | null;
  payment: PaymentInfo | null;
  parking: ParkingInfo | null;
  goodForChildren: boolean | null;
  reservable: boolean | null;
}

/**
 * 大阪弁の元気なグルメ女子「天満こはる」の一言アドバイスを生成する純粋ルールベース関数。
 * - LLM API 不使用・ゼロコスト・決定的出力
 * - 現代的で自然な大阪弁（一人称「うち」、昭和漫才調は禁止）
 */
export function generateKoharuComment(input: KoharuCommentInput): string {
  const {
    scene,
    openingStatus,
    isLowSampleRisk,
    isMajorChain,
    bayesianScore,
    userRatingCount,
    distanceMeters,
    priceLevel,
    payment,
    parking,
    goodForChildren,
    reservable,
  } = input;

  const isCashOnly = payment?.cashOnly === true;
  const hasParking = parking?.hasParking === true;
  const isChildFriendly = goodForChildren === true;
  const isReservable = reservable === true;

  // 1. 最優先：まもなく中休み・L.O.トラップ
  if (openingStatus.status === "CLOSING_SOON") {
    if (openingStatus.minutesUntilClose !== null) {
      return `あと${openingStatus.minutesUntilClose}分で中休みかL.O.やで！行くなら今すぐ急いだほうがええな！`;
    }
    return "もうすぐ中休みかL.O.やで！行くなら急いだほうがええな！";
  }

  // 2. 営業時間外・中休み中
  if (openingStatus.status === "CLOSED") {
    return "今は中休みか営業時間外みたいやで。行く前に最新情報もチェックしときや〜";
  }

  // 3. ★4.7以上だが件数少なめリスク
  if (isLowSampleRisk) {
    return "星は高いけど口コミまだ少なめやから、食べログ査定もチラ見しときや〜";
  }

  // 4. 現金のみトラップ
  if (isCashOnly) {
    if (scene === "family_car" && hasParking) {
      return "駐車場あるんは助かるけど、ここ現金のみ注意やで！財布の中チェックしときや！";
    }
    return "ここ現金のみ注意やで！財布の中チェックしときや！";
  }

  // 5. 車・家族シーン特化
  if (scene === "family_car") {
    if (hasParking && isChildFriendly) {
      return "駐車場も子連れ対応もバッチリ！車でも安心して行けるで！";
    }
    if (hasParking) {
      return "駐車場ありやから車で行きやすいで！混みそうなら予約も確認しときや〜";
    }
    if (isChildFriendly) {
      return "子連れOKで入りやすいで！車なら下のボタンから周辺コインPも探せるしな！";
    }
  }

  // 6. 一人飯シーン特化
  if (scene === "solo") {
    if (priceLevel === "PRICE_LEVEL_INEXPENSIVE" && distanceMeters <= 400) {
      return "近くてコスパもええし、サクッと一人飯にぴったりやで！";
    }
    if (distanceMeters <= 250) {
      return "ここからめちゃ近いで！お腹空いてたらまずここ覗いてみよか！";
    }
  }

  // 7. 出張・名物シーン特化
  if (scene === "business_local") {
    if (!isMajorChain && bayesianScore >= 4.25 && userRatingCount >= 100) {
      return "地元の口コミもたっぷりあってハズレなし！出張メシの鉄板やで！";
    }
    if (isMajorChain) {
      return "おなじみのチェーン店やな。地元メシ探すなら「チェーン除く」ONもおすすめやで！";
    }
  }

  // 8. 高ベイズスコア＋高口コミ数の鉄板店
  if (!isMajorChain && bayesianScore >= 4.3 && userRatingCount >= 150) {
    return "口コミ数もしっかりあってハズレなしの鉄板店やで！うちも推せるわ〜";
  }

  // 9. 大手チェーン店
  if (isMajorChain) {
    return "安定のチェーン店やな！サクッと済ませたいときは安心感あるで〜";
  }

  // 10. 予約可・高価格帯
  if (
    isReservable &&
    (priceLevel === "PRICE_LEVEL_EXPENSIVE" ||
      priceLevel === "PRICE_LEVEL_VERY_EXPENSIVE")
  ) {
    return "ちょっとええお店やな！予約できるみたいやし、先に押さえとくと安心やで！";
  }

  // 11. 子連れOK・駐車場ありの一般アドバイス
  if (hasParking && isChildFriendly) {
    return "駐車場もあって子連れOK！家族みんなでゆっくり楽しめそうやな！";
  }
  if (isChildFriendly) {
    return "子連れOKで気兼ねなく行けそうやな！うちもこういうお店好きやわ〜";
  }
  if (hasParking) {
    return "駐車場あるんありがたいな！車移動のときにも重宝するで！";
  }

  // 12. 駅近
  if (distanceMeters <= 250) {
    return "ここからすぐ近くやで！迷ったらまずここ候補に入れてみてもええんちゃう？";
  }

  // 13. フォールバック
  return "うち的にけっこう気になるお店やな〜、食べログ査定もあわせて見てみよか！";
}
