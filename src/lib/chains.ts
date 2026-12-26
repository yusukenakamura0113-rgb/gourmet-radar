/**
 * 日本の主要飲食チェーン店判定ロジック
 * 個人店・地元名店を上位に出しやすくするための判定辞書（誤爆防止のため短い店名は境界一致を使用）
 */

const SUBSTRING_CHAIN_BRANDS: string[] = [
  // ファミレス・洋食・パスタチェーン
  "サイゼリヤ",
  "ガスト",
  "バーミヤン",
  "ジョナサン",
  "夢庵",
  "しゃぶ葉",
  "藍屋",
  "デニーズ",
  "ロイヤルホスト",
  "ココス",
  "coco's",
  "ジョイフル",
  "びっくりドンキー",
  "ビッグボーイ",
  "ブロンコビリー",
  "フォルクス",
  "不二家レストラン",
  "大戸屋",
  "やよい軒",
  "和食さと",
  "とんでん",
  "華屋与兵衛",
  "鎌倉パスタ",
  "洋麺屋五右衛門",
  "カプリチョーザ",
  "ポポラマーマ",
  "ジョリーパスタ",
  "ベビーフェイスプラネッツ",
  "むさしの森珈琲",
  "高倉町珈琲",

  // ファストフード・牛丼・うどん・カレー・弁当チェーン
  "マクドナルド",
  "mcdonald",
  "モスバーガー",
  "バーガーキング",
  "burger king",
  "ロッテリア",
  "ゼッテリア",
  "フレッシュネスバーガー",
  "ウェンディーズ",
  "ファーストキッチン",
  "ケンタッキー",
  "kfc",
  "サブウェイ",
  "subway",
  "吉野家",
  "すき家",
  "なか卯",
  "松のや",
  "かつや",
  "てんや",
  "富士そば",
  "ゆで太郎",
  "小諸そば",
  "丸亀製麺",
  "はなまるうどん",
  "リンガーハット",
  "coco壱番屋",
  "ココイチ",
  "ゴーゴーカレー",
  "日乃屋カレー",
  "まいどおおきに食堂",
  "ほっともっと",
  "オリジン弁当",
  "キッチンオリジン",
  "ピザハット",
  "ドミノ・ピザ",
  "ドミノピザ",
  "ピザーラ",
  "シェーキーズ",
  "サーティワン",
  "ミスタードーナツ",
  "クリスピー・クリーム",
  "銀だこ",
  "築地銀だこ",

  // 回転寿司・海鮮チェーン
  "スシロー",
  "くら寿司",
  "はま寿司",
  "魚べい",
  "かっぱ寿司",
  "元気寿司",
  "がってん寿司",
  "すしざんまい",
  "磯丸水産",
  "回転寿司みさき",
  "大起水産",

  // ラーメン・中華チェーン
  "一蘭",
  "一風堂",
  "天下一品",
  "日高屋",
  "餃子の王将",
  "大阪王将",
  "幸楽苑",
  "山岡家",
  "来来亭",
  "町田商店",
  "魂心家",
  "壱角家",
  "魁力屋",
  "ずんどう屋",
  "蒙古タンメン中本",
  "どうとんぼり神座",
  "スガキヤ",
  "舎鈴",
  "三田製麺所",
  "花月嵐",
  "ぎょうざの満洲",
  "揚州商人",
  "紅虎餃子房",
  "丸源ラーメン",
  "横綱ラーメン",
  "ラーメン横綱",
  "味千ラーメン",

  // カフェ・ドリンクチェーン
  "スターバックス",
  "starbucks",
  "ドトール",
  "doutor",
  "タリーズ",
  "tully's",
  "サンマルクカフェ",
  "コメダ珈琲",
  "星乃珈琲",
  "珈琲館",
  "エクセルシオール",
  "プロント",
  "pronto",
  "カフェ・ベローチェ",
  "ベローチェ",
  "上島珈琲店",
  "カフェ・ド・クリエ",
  "ルノアール",
  "椿屋珈琲",
  "シアトルズベスト",
  "ブルーボトルコーヒー",
  "ゴンチャ",
  "gong cha",
  "倉式珈琲店",
  "ナナズグリーンティー",
  "アフタヌーンティー・ティールーム",

  // 居酒屋・焼鳥・焼肉・ステーキチェーン
  "鳥貴族",
  "串カツ田中",
  "塚田農場",
  "ミライザカ",
  "鳥メロ",
  "魚民",
  "白木屋",
  "笑笑",
  "山内農場",
  "目利きの銀次",
  "やるき茶屋",
  "土間土間",
  "甘太郎",
  "養老乃瀧",
  "つぼ八",
  "村さ来",
  "世界の山ちゃん",
  "風来坊",
  "てけてけ",
  "伝串",
  "キリンシティ",
  "銀座ライオン",
  "やきとりセンター",
  "くいもの屋わん",
  "牛角",
  "焼肉きんぐ",
  "安楽亭",
  "七輪焼肉安安",
  "焼肉ライク",
  "ワンカルビ",
  "すたみな太郎",
  "しゃぶしゃぶ温野菜",
  "温野菜",
  "木曽路",
  "モーモーパラダイス",
  "いきなり！ステーキ",
  "いきなりステーキ",
  "ペッパーランチ",
  "ステーキ宮",
  "ステーキガスト",
  "焼肉の和民",
  "鳥良商店",
  "磯丸水産",
  "赤から",
  "千年の宴",
  "福しん",
  "餃子の満洲",
];

/**
 * 短い名称のため先頭一致や区切り一致で判定するブランド（個人店への誤爆防止）
 * 例: 「小松屋」「浜松屋」を「松屋」と誤判定しない
 */
const BOUNDARY_CHAIN_PATTERNS: { brand: string; pattern: RegExp }[] = [
  { brand: "松屋", pattern: /^松屋(\s|$|[\u3000・\-－（(])/ },
  { brand: "和民", pattern: /(^|[\s\u3000])和民([\s\u3000]|$|店)/ },
  { brand: "庄や", pattern: /(^|[\s\u3000])庄や([\s\u3000]|$|店)/ },
  { brand: "HUB", pattern: /^(HUB|英国風パブ[\s\u3000]*HUB)([\s\u3000]|$)/ },
  { brand: "新時代", pattern: /^新時代(\s|[\u3000]|$|44)/ },
  { brand: "神座", pattern: /(^|[\s\u3000])神座([\s\u3000]|$|店)/ },
];

const CHAIN_PRIMARY_TYPES = [
  "ファミリー レストラン",
  "ファミリーレストラン",
  "ファストフード",
  "フードコート",
];

function normalizeForChainMatch(input: string): string {
  return input
    .normalize("NFKC")
    .toLowerCase()
    .trim();
}

export interface ChainDetectionResult {
  isChain: boolean;
  matchedBrand: string | null;
}

/**
 * 店名と主カテゴリから大手飲食チェーン店かどうかを判定する。
 */
export function detectMajorChain(
  name: string,
  primaryTypeDisplayName?: string | null
): ChainDetectionResult {
  const normName = normalizeForChainMatch(name);

  for (const brand of SUBSTRING_CHAIN_BRANDS) {
    if (normName.includes(normalizeForChainMatch(brand))) {
      return { isChain: true, matchedBrand: brand };
    }
  }

  for (const entry of BOUNDARY_CHAIN_PATTERNS) {
    if (entry.pattern.test(name.normalize("NFKC").trim())) {
      return { isChain: true, matchedBrand: entry.brand };
    }
  }

  if (primaryTypeDisplayName) {
    const normType = normalizeForChainMatch(primaryTypeDisplayName);
    for (const chainType of CHAIN_PRIMARY_TYPES) {
      if (normType.includes(normalizeForChainMatch(chainType))) {
        return { isChain: true, matchedBrand: primaryTypeDisplayName };
      }
    }
  }

  return { isChain: false, matchedBrand: null };
}
