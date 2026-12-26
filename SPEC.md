# GourmetRadar 仕様書 (SPEC.md)

## 1. 概要
**GourmetRadar** は、スマートフォンの現在地（または選択したエリア）から周囲の飲食店を検索し、評価と口コミ件数を組み合わせた **ベイズ平均（信頼度順）** でランキング表示するモバイルファースト・ステートレス PWA アプリケーションです。

## 2. 技術スタック
- **フレームワーク**: Next.js (App Router) + TypeScript
- **スタイリング**: Tailwind CSS (モバイルファースト / 片手操作最適化)
- **アイコン**: Lucide React
- **データソース**: Google Places API (New) `POST https://places.googleapis.com/v1/places:searchNearby`
- **データ永続化**: なし（完全ステートレス構成・外部DBなし）
- **テスト**: Vitest (単体テスト)
- **PWA**: Web App Manifest (`public/manifest.json`), SVG アイコン (`public/icons/`), Service Worker (`public/sw.js`)
- **APIリクエスト節約**: クライアント `sessionStorage` キャッシュ（緯度経度を小数点第3位・約100m単位で丸めた座標＋半径＋ジャンル＋優先度、有効期限5分間）＋デバウンス・ローディング中ボタン無効化

## 3. アーキテクチャ & セキュリティ

### 3.1 APIキー秘匿プロキシ (`src/app/api/places/route.ts`)
- 環境変数 `GOOGLE_PLACES_API_KEY` はサーバーサイドのみで参照し、`NEXT_PUBLIC_` プレフィックスは使用しない。
- クライアントから `GET /api/places` でリクエストを受け、サーバー側から Google Places API (New) を呼び出す。

#### クエリパラメータ
| パラメータ | 型 | 制約 / 既定値 | 説明 |
| --- | --- | --- | --- |
| `lat` | `number` | `-90` 〜 `90` (必須) | 検索中心の緯度 |
| `lng` | `number` | `-180` 〜 `180` (必須) | 検索中心の経度 |
| `radius` | `number` | `300` 〜 `3000` (既定: `1000`) | 検索半径 (m) |
| `genre` | `string` | 全32ジャンル（`all`, `ramen`, `noodle`, `sushi`, `izakaya`, `yakitori`, `yakiniku`, `japanese`, `tonkatsu`, `seafood`, `hotpot`, `italian`, `pizza`, `french`, `western`, `steak`, `hamburger`, `spanish`, `mexican`, `chinese`, `korean`, `curry`, `ethnic`, `cafe`, `bakery`, `sweets`, `bar`, `fine_dining`, `buffet`, `breakfast`, `family_fast`, `healthy` / 既定: `all`） | 飲食店ジャンル |
| `rankPreference` | `string` | `"POPULARITY"` \| `"DISTANCE"` (既定: `"POPULARITY"`) | Places API の取得優先順 |

#### Google Places API (New) リクエスト仕様
- **Endpoint**: `POST https://places.googleapis.com/v1/places:searchNearby`
- **Headers**:
  - `Content-Type: application/json`
  - `X-Goog-Api-Key: <GOOGLE_PLACES_API_KEY>`
  - `X-Goog-FieldMask` (厳密限定・Place Details追加呼出やreviews取得は禁止):
    `places.id,places.displayName,places.formattedAddress,places.location,places.rating,places.userRatingCount,places.priceLevel,places.currentOpeningHours.openNow,places.googleMapsUri,places.primaryTypeDisplayName`
- **Body**:
  - `languageCode: "ja"`
  - `maxResultCount: 20`
  - `rankPreference`: `"POPULARITY"` または `"DISTANCE"`
  - `includedPrimaryTypes`: ジャンルに応じた Table A タイプ配列（ホテル・映画館・商業施設などの飲食店以外を除外するため主カテゴリに限定）
  - `locationRestriction.circle`: 指定緯度経度と半径

#### ジャンルと `includedTypes` の対応
- `all`: `["restaurant", "cafe", "ramen_restaurant", "sushi_restaurant", "japanese_restaurant", "bar"]`
- `ramen`: `["ramen_restaurant"]`
- `cafe`: `["cafe", "coffee_shop"]`
- `izakaya`: `["bar", "pub"]`
- `japanese`: `["japanese_restaurant"]`
- `western`: `["italian_restaurant", "french_restaurant", "american_restaurant", "hamburger_restaurant", "steak_house"]`
- `yakiniku`: `["barbecue_restaurant", "steak_house", "korean_restaurant"]`
- `sushi`: `["sushi_restaurant"]`

#### モックモード
- `GOOGLE_PLACES_API_KEY` が未設定（空文字含む）または `"MOCK"` の場合、外部APIへ通信せず、指定座標周辺に配置されたリアルなダミー飲食店データ（15件）を返す。
- レスポンスに `mode: "mock" | "live"` を含め、UI 上でモック動作中であることを明示する。

## 4. ランキング・フィルタロジック (`src/lib/ranking.ts`)

### 4.1 ベイズ平均スコア
口コミ件数が極端に少ない高評価店が上位を独占するのを防ぐため、ベイズ平均（重み付き評価）を使用する。

$$\text{BayesianScore} = \frac{v}{v + m} \cdot R + \frac{m}{v + m} \cdot C$$

- $R$: 店舗の星評価 (`rating`)
- $v$: 口コミ件数 (`userRatingCount`)
- $C$: 検索結果全体の平均評価 (`meanRating`、評価付き店舗が0件の場合は `3.8`)
- $m$: 事前重み定数 (デフォルト `30`)

### 4.2 距離計算
- Haversine 公式により現在地 `(lat1, lng1)` から各店舗 `(lat2, lng2)` までの直線距離（m）を算出する（地球半径 $R = 6,371,000\text{ m}$）。
- 表示フォーマット: `1000m` 未満は整数 `m`（例: `280m`）、`1000m` 以上は小数第1位 `km`（例: `1.4km`）。

### 4.3 クライアント側ソート & フィルタ（API再通信なし）
- **ソート**:
  1. おすすめ順（ベイズ平均スコア降順・デフォルト）
  2. 星評価順（`rating` 降順）
  3. 口コミ数順（`userRatingCount` 降順）
  4. 近い順（直線距離昇順）
- **フィルタ**:
  - 営業中のみトグル (`openNow === true`)
  - 最低口コミ件数（すべて / 10件以上 / 30件以上 / 100件以上）

## 5. UI 構成（モバイルファースト・片手操作最適化）
1. **上部固定ヘッダー**: アプリロゴ、モック状態バッジ、現在地取得ボタン (Geolocation API)、全国約 9,026 駅対応の駅検索モーダル（`GET /api/stations`・国土数値情報 N02-24 ベース、駅名・路線名・47都道府県フィルタ・最近選んだ駅履歴）。
2. **検索条件バー**: 半径チップ（500m / 1km / 2km / 3km）、ジャンルチップ（横スクロール）、API取得優先度切替、再検索ボタン。
3. **フィルタ＆並び替えバー**: 営業中のみトグル、最低口コミ件数フィルタ、ソート切替、表示件数サマリー。
4. **店舗カード**: 順位バッジ（1〜3位強調）、店名・ジャンル・営業状態バッジ、大きな星評価＋口コミ件数＋ベイズスコア参考値＋価格帯（¥〜¥¥¥¥）、距離・住所、「Googleマップで開く」ボタン、「食べログで検索」補助リンク。
