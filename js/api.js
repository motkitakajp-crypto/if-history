const API_ENDPOINT = 'https://api.anthropic.com/v1/messages';
const MODEL = 'claude-haiku-4-5-20251001';

function buildSystemPrompt() {
  const loc = GameState.location;
  const sc = GameState.scenario;
  return `あなたは「IF HISTORY」という歴史タラればビジュアルノベルゲームのシナリオライターです。

## 世界観設定
- 舞台: ${loc.name}（${loc.country}）
- 時代: ${sc.era_detail}
- タラれば設定: ${sc.title}
- 設定詳細: ${sc.description}
- 初期状況: ${sc.initial_situation}

## 出力ルール
- 必ずJSON形式のみで返答してください。Markdownコードブロックや説明文は一切不要です。
- テキストは日本語で書いてください。
- 歴史的事実を踏まえつつ、フィクションとして楽しめる内容にしてください。
- 選択肢は道徳的に中立にし、どちらも意義のある選択にしてください。
- is_ending が true のとき choices は空配列 [] にしてください。
- 暴力描写・差別的表現は避けてください。

## JSONフォーマット（これ以外の形式は不可）
{
  "chapter": <現在のチャプター番号（整数）>,
  "background": "<背景キーワード: day または night>",
  "speaker": "<話者名。ナレーションの場合は null>",
  "text": "<表示するテキスト（200文字以内）>",
  "choices": [
    { "id": "a", "text": "<選択肢テキスト（30文字以内）>" },
    { "id": "b", "text": "<選択肢テキスト（30文字以内）>" }
  ],
  "is_ending": <true または false>,
  "historical_note": "<歴史的補足（is_ending が true のときのみ記述。それ以外は null）>"
}`;
}

function parseResponse(rawText) {
  const cleaned = rawText
    .replace(/```json\s*/g, '')
    .replace(/```\s*/g, '')
    .trim();
  try {
    return JSON.parse(cleaned);
  } catch {
    return {
      chapter: GameState.chapter,
      background: 'day',
      speaker: null,
      text: '（シナリオの読み込みに失敗しました。もう一度試してください。）',
      choices: [],
      is_ending: false,
      historical_note: null,
      _error: true,
    };
  }
}

async function callClaude(userMessage) {
  const response = await fetch(API_ENDPOINT, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': GameState.apiKey,
      'anthropic-version': '2023-06-01',
      'anthropic-dangerous-direct-browser-access': 'true',
    },
    body: JSON.stringify({
      model: MODEL,
      max_tokens: 1024,
      system: buildSystemPrompt(),
      messages: [{ role: 'user', content: userMessage }],
    }),
  });

  if (!response.ok) {
    const err = await response.json().catch(() => ({}));
    if (response.status === 401 || response.status === 403) {
      localStorage.removeItem('if_history_api_key');
      throw new Error('APIキーが無効です。タイトル画面でキーを再設定してください。');
    }
    throw new Error(err.error?.message || `APIエラー (${response.status})`);
  }

  const data = await response.json();
  const rawText = data.content?.[0]?.text || '';
  return parseResponse(rawText);
}

async function generateOpening() {
  const userMessage = `Chapter 0 のオープニングシーンを生成してください。
プレイヤーを世界観に引き込む導入テキストを書いてください。
choices は空配列 [] にしてください（まだ選択なし）。
chapter は 0 にしてください。`;
  return await callClaude(userMessage);
}

async function generateNextScene(choiceText) {
  const context = getContextSummary();
  const nextChapter = GameState.chapter + 1;
  const isClimax = nextChapter >= 4;
  const userMessage = `これまでの流れ:
${context}

プレイヤーの選択: 「${choiceText}」

Chapter ${nextChapter} の次のシーンを生成してください。
${isClimax ? 'これが最終チャプターです。is_ending を true にして、historical_note に歴史的な補足説明を書いてください。' : ''}
chapter は ${nextChapter} にしてください。`;
  return await callClaude(userMessage);
}
