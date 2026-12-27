# GourmetRadar v2 (Koharu Edition)

スマホの現在地または全国約 9,026 駅から周囲の飲食店を検索し、**ラストオーダー／中休み判定・二重査定・4つのシーン別ランキング・ルールベース「天満こはる」一言アドバイス**を備えたモバイルファースト PWA です。

## v2 (Koharu Edition) の 5 大機能
1. **API プロキシ拡張 (`ENABLE_EXTENDED_FIELDS`)**: Enterprise 基本フィールドに加え、決済方法（現金のみ／カード可）・駐車場・子連れOK・予約可の Atmosphere フィールドを安全にサーバー側で取得（Place Details 個別呼出や `reviews` 取得なし）。
2. **ラストオーダー＆中休み判定 (`src/lib/hours.ts`)**: `currentOpeningHours` から JST 基準で `OPEN` / `CLOSING_SOON`（残り45分以内・残り分数表示）/ `CLOSED` / `UNKNOWN` を自動判定。
3. **二重査定・信頼度・4つのシーン別ランキング (`src/lib/ranking.ts`)**:
   - **標準**（1km / m=30）・**一人飯**（500m / m=20 / 営業中優先・安近加点）・**車・家族**（3km / m=30 / 最低30件・駐車場＆子連れ加点）・**出張・名物**（2km / m=50 / チェーン除外ON・高信頼度重視）
   - `★4.7以上かつ20件未満` に「件数少なめ注意」フラグ、主要飲食チェーン自動判定＆除外トグル、食べログ風「独自グルメ指数（3.00〜4.20）」表示。
4. **ルールベース「天満こはる」一言アドバイス (`src/lib/koharuComment.ts`)**: LLM API を使わず、自然な現代大阪弁で実務トラップやシーン別のおすすめポイントを 1 行表示。
5. **スマホ片手最適化 UI ＆ 4 つのワンタップ外部導線**:
   - 全国 9,026 駅検索モーダル（国土数値情報 N02-24 ベース・API消費ゼロ）＆全 32 ジャンル選択モーダル
   - 各店舗カードから **Googleマップ / 食べログ査定 / 周辺コインP / 最新・売切確認** を 1 タップで起動
   - クライアント `sessionStorage` 5 分間キャッシュ（約 100m グリッド丸め）で重複 API 課金を防止

---

## 1. ローカル起動手順

```bash
# 依存パッケージをインストール
npm install

# 開発サーバーを起動（APIキー未設定または MOCK で 15 件のテストデータ動作）
npm run dev
```

ブラウザで `http://localhost:3000` を開きます。

```bash
# 単体テスト（Vitest: 営業時間判定・ランキング・こはるコメント・チェーン判定・キャッシュ・全国駅）
npm test

# 本番ビルド
npm run build

# 本番サーバー起動
npm start
```

---

## 2. `.env.local` 設定手順

`.env.example` をコピーして `.env.local` を作成します。

```bash
cp .env.example .env.local
```

`.env.local`:
```env
# Google Places API (New) のサーバーサイド API キー（未設定または MOCK でモックモード）
GOOGLE_PLACES_API_KEY=あなたのGoogle_Places_APIキー

# Atmosphere 拡張フィールド（決済・駐車場・子連れ・予約可）を取得するか（既定: true）
ENABLE_EXTENDED_FIELDS=true
```

### SKU と日次クォータ上限設定の注意点
- `ENABLE_EXTENDED_FIELDS=false`: **Enterprise SKU** のみ（基本情報・評価・営業時間・L.O.判定）
- `ENABLE_EXTENDED_FIELDS=true`（デフォルト）: **Enterprise + Atmosphere SKU**（上記に加え、現金のみ・カード可・駐車場・子連れOK・予約可を取得）
- 想定外の課金を防ぐため、Google Cloud Console の **「Google Maps Platform → 割り当て」**（または **「お支払い → 予算とアラート」**）で以下を設定することを推奨します：
  - **`SearchNearbyRequest per day` の日次クォータ上限を `30` 回/日**（月間約 900 回・無料枠 1,000 回/月 の範囲内に収める設定）
  - ※ 無料トライアルアカウント中は Google 側の仕様でクォータ編集がロックされる場合がありますが、アップグレードしない限り自動課金は発生しません。フルアカウント移行後は必ず日次上限（30回/日）または予算アラートを設定してください。
- API キーの「API の制限」は **Places API (New)** のみに限定してください（サーバーサイド呼出のため HTTP リファラー制限は設定しないでください）。

---

## 3. Vercel へのデプロイ手順

スマホの現在地取得（Geolocation API）と PWA「ホーム画面に追加」には **HTTPS** が必須です。

1. リポジトリを GitHub にプッシュします（`.env.local` は `.gitignore` で除外済み）。
2. [Vercel](https://vercel.com/new) でリポジトリをインポートします（Framework Preset: **Next.js**）。
3. **Environment Variables** に以下を登録します：
   - `GOOGLE_PLACES_API_KEY`: Google Places API キー（モック確認のみなら `MOCK`）
   - `ENABLE_EXTENDED_FIELDS`: `true`（コストを抑えたい場合は `false`）
4. **Deploy** をクリックします。
5. 発行された `https://〜.vercel.app` をスマホの Safari / Chrome で開き、「ホーム画面に追加」を実行するとスタンドアロン PWA として利用できます。
