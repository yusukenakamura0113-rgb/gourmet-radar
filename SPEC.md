# GourmetRadar v2 (Koharu Edition) 仕様書 (SPEC.md)

## 1. 概要
**GourmetRadar v2 (Koharu Edition)** は、スマホの現在地または全国約 9,026 駅から周囲の飲食店を検索し、**ラストオーダー／中休み判定**・**二重査定＆信頼度フラグ**・**4つのシーン別ランキング**・**ルールベース「天満こはる」一言アドバイス**・**4つのワンタップ外部導線**を備えたモバイルファースト PWA です。

## 2. 技術スタック・制約
- **フレームワーク**: Next.js (App Router) + TypeScript + Tailwind CSS + Vitest
- **データ永続化**: 外部 DB なし（完全ステートレス、`sessionStorage` 5 分キャッシュで重複課金防止）
- **外部 API**: Google Places API (New) `POST https://places.googleapis.com/v1/places:searchNearby` のみ使用
  - Place Details 個別追加呼び出しおよび `places.reviews` の取得は禁止
- **キャラクター助言**: LLM API 不使用（100% 軽量な純粋ルールベース関数 `src/lib/koharuComment.ts`）
- **PWA**: `public/manifest.json`, `public/icons/*.svg`, `public/sw.js`

---

## 3. v2 変更点・5大強化機能

### 3.1 API プロキシ拡張 (`src/app/api/places/route.ts`)
- サーバー側環境変数:
  - `GOOGLE_PLACES_API_KEY`: 未設定または `"MOCK"` 時は、5大機能の全エッジケースを含むダミー 15 店舗を返却。
  - `ENABLE_EXTENDED_FIELDS`: `"true"`（デフォルト）時に Atmosphere フィールドを結合。`"false"` で Enterprise SKU のみに抑制可能。
- **基本 `X-Goog-FieldMask` (Enterprise SKU)**:
  `places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.currentOpeningHours,places.googleMapsUri,places.primaryTypeDisplayName`
- **拡張 `X-Goog-FieldMask` (`ENABLE_EXTENDED_FIELDS=true` 時に結合・Enterprise + Atmosphere SKU)**:
  `places.paymentOptions,places.parkingOptions,places.goodForChildren,places.reservable`
- `languageCode: "ja"`, `maxResultCount: 20`。`genre=all` 時は `excludedPrimaryTypes`（`fast_food_restaurant`, `family_restaurant`, `food_court`）で個人店の取得比率を高める。
- クエリパラメータ: `lat`, `lng`, `radius` (300〜3000m), `genre` (全32ジャンル), `rankPreference` (`"POPULARITY" | "DISTANCE"`)。

### 3.2 ラストオーダー＆中休み判定 (`src/lib/hours.ts`)
`currentOpeningHours`（`openNow`, `nextCloseTime`, `periods`）から現在時刻（JST 基準）で営業状態を算出する純粋関数 `evaluateOpeningStatus(openingHours, now)` を提供。
- `OPEN`: 営業中（次の閉店・中休みまで 45 分超）
- `CLOSING_SOON`: まもなく終了・中休み注意（残り 45 分以内、残り分数 `minutesUntilClose` を算出）
- `CLOSED`: 営業時間外／中休み中
- `UNKNOWN`: 営業時間データなし（要確認）

### 3.3 二重査定・信頼度・シーン別ランキング (`src/lib/ranking.ts`)
- **ベイズ平均スコア**: `calculateBayesianScore(rating, count, meanRating, m)`
- **信頼度フラグ**:
  - `isLowSampleRisk`: `rating >= 4.7 && userRatingCount < 20`（「件数少なめ注意」バッジ対象）
  - `isMajorChain`: 日本の主要飲食チェーン約 150 ブランド＋ファミレス／ファストフード属性の自動判定（フィルタ除外＆控えめ補正）
- **4つのシーン別モード (`SceneMode`)**:
  | シーン | 既定半径 | ベイズ `m` | 既定フィルタ | スコア補正 |
  | --- | --- | --- | --- | --- |
  | `standard` (標準) | 1000m | 30 | バランス重視 | 口コミ対数圧縮＋チェーン控えめ補正 |
  | `solo` (一人飯) | 500m | 20 | 営業中のみ ON | 価格帯安め＋近距離を加点、閉店間際を微減点 |
  | `family_car` (車・家族) | 3000m | 30 | 最低口コミ 30 件 | 駐車場あり・子連れ OK・予約可を大きく加点 |
  | `business_local` (出張・名物) | 2000m | 50 | チェーン除外 ON・最低 30 件 | 高信頼度・高口コミの地元店を重視、低件数リスク減点 |
- **独自グルメ指数 (`gourmetIndex`)**: 食べログの点数感覚（3.05＝標準 / 3.50 超＝名店帯）に換算した 2.90〜4.20 の独自指標（※食べログ公式値ではない旨を明記）。

### 3.4 ルールベース「天満こはる」一言アドバイス (`src/lib/koharuComment.ts`)
現代的で自然な大阪弁（一人称「うち」、昭和漫才調禁止）で、店舗の実務トラップ（L.O.間近・低件数リスク・現金のみ）や選択中シーンに応じた 1 行アドバイスをルールベースで生成。

### 3.5 スマホ片手最適化 UI・4つのワンタップ導線
- **上部固定ヘッダー**: 現在地取得（Geolocation API）＋全国 9,026 駅検索モーダル（`GET /api/stations`、国土数値情報 N02-24 ベース）。
- **シーン切替ピル**: `標準` / `一人飯` / `車・家族` / `出張・名物` の 4 ピルでワンタップ切替。
- **検索条件＆フィルタバー**: 半径（500m〜3km）、全 32 ジャンル、営業中のみ、駐車場ありのみ、子連れ OK のみ、チェーン除外、最低口コミ件数（すべて / 10 / 30 / 100）、4 種ソート（API 再通信なし）。
- **店舗カード**: 順位・店名・ジャンル・距離・価格帯・営業ステータスバッジ・星評価＆グルメ指数＆ベイズスコア＆`件数少なめ注意`・設備＆実務トラップバッジ・こはる一言コメント枠・4 つのワンタップ外部導線（Googleマップ / 食べログ査定 / 周辺コインP / 最新・売切確認）。
