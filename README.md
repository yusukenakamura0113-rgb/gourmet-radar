# GourmetRadar

スマホの現在地から周囲の飲食店を検索し、評価と口コミ件数を組み合わせた **ベイズ平均（信頼度順）** でランキング表示するモバイルファースト PWA アプリです。

## 主な特徴
- **ベイズ平均ランキング**: 口コミ件数が少ない高評価店（例: ★4.9・数件）に引っ張られず、十分な口コミに裏付けられた実力店を上位に表示します。
- **完全ステートレス & APIキー秘匿**: 外部 DB 不要。`GOOGLE_PLACES_API_KEY` は Next.js API Route（サーバー側）でのみ利用し、ブラウザに露出しません。
- **無料枠保護（APIリクエスト節約）**:
  - フィールドマスク（`X-Goog-FieldMask`）を必須10項目に厳密限定（Place Details 追加呼出や reviews 取得なし）。
  - 緯度経度を小数点第3位（約100mグリッド）に丸めた条件で `sessionStorage` に **5分間キャッシュ** し、リロードやタブ切替での重複リクエストを防止。
  - デバウンスとローディング中のボタン無効化で連続タップによる多重送信を防止。
  - 営業中フィルタ・最低口コミ件数フィルタ・ソート切替はクライアント側で即時実行（API通信なし）。
- **全国 約 9,026 駅の高速検索**: 国土交通省「国土数値情報（鉄道データ N02-24）」をサーバー側に内蔵（`/api/stations`）し、Google Places API の無料枠を一切消費せずに、駅名・路線名・47都道府県から全国のあらゆる駅を選択できます。
- **PWA 対応**: `public/manifest.json`、SVG アイコン（`public/icons/`）、Apple Web App メタデータ、Service Worker を備え、スマホのホーム画面に追加してスタンドアロン起動できます。

---

## 1. ローカル起動手順

### 前提条件
- Node.js 20 以上（LTS 推奨）

### セットアップと起動
```bash
# 依存パッケージをインストール
npm install

# 開発サーバーを起動（APIキー未設定でもモックモード15件で動作します）
npm run dev
```

ブラウザで `http://localhost:3000` を開くと起動します。

### テストと本番ビルド確認
```bash
# 単体テスト（Vitest: ベイズ平均・距離計算・キャッシュ）
npm test

# 本番ビルド
npm run build

# 本番サーバー起動
npm start
```

---

## 2. `.env.local` 設定手順（実データで検索する場合）

`.env.example` をコピーして `.env.local` を作成し、Google Places API (New) の API キーを設定します。

```bash
cp .env.example .env.local
```

`.env.local`:
```env
GOOGLE_PLACES_API_KEY=あなたのGoogle_Places_APIキー
```

> **モックモードについて**
> `GOOGLE_PLACES_API_KEY` を未設定のままにするか `MOCK` を設定すると、外部 API を呼ばずにダミー店舗データ（15件）で動作確認できます。

### Google Cloud 側の準備メモ
1. Google Cloud Console でプロジェクトを作成し、**Places API (New)** を有効化します。
2. 認証情報から API キーを作成し、必要に応じて「API の制限」で **Places API (New)** のみに限定します（サーバーサイド呼出のため HTTP リファラー制限は設定しないでください）。

---

## 3. Vercel へのデプロイ手順

スマホの現在地取得（Geolocation API）や PWA のホーム画面追加は **HTTPS 環境** が必須のため、Vercel へのデプロイが最適です。

1. このリポジトリを GitHub / GitLab / Bitbucket にプッシュします。
2. [Vercel](https://vercel.com/) にログインし、**Add New... → Project** からリポジトリをインポートします。
   - Framework Preset は自動的に **Next.js** が選択されます。
3. **Environment Variables** セクションで以下を登録します。
   - **Key**: `GOOGLE_PLACES_API_KEY`
   - **Value**: Google Cloud で発行した API キー（動作確認のみなら `MOCK` でも可）
   - **Environments**: `Production` / `Preview` / `Development` にチェック
4. **Deploy** をクリックしてデプロイを完了します。
5. 発行された HTTPS URL をスマホの Safari（iOS）または Chrome（Android）で開き、「ホーム画面に追加」を実行すると PWA アプリとして快適に利用できます。

### すでにデプロイ済みのプロジェクトで環境変数を更新する場合
Vercel ダッシュボードの **Project → Settings → Environment Variables** から `GOOGLE_PLACES_API_KEY` を追加・変更し、**Deployments → Redeploy** を実行してください。
