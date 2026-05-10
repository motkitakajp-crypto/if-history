const GameState = {
  location: null,
  scenario: null,
  chapter: 0,
  history: [],
  apiKey: '',
  currentScene: null,
  lastError: null,
};

function initState(locationData, scenarioData) {
  GameState.location = locationData;
  GameState.scenario = scenarioData;
  GameState.chapter = 0;
  GameState.history = [];
  GameState.apiKey = localStorage.getItem('if_history_api_key') || '';
  GameState.currentScene = null;
  GameState.lastError = null;
}

function addHistory(scene, playerChoice) {
  GameState.history.push({
    chapter: scene.chapter,
    speaker: scene.speaker,
    text: scene.text,
    choice: playerChoice || null,
  });
}

function getContextSummary() {
  return GameState.history
    .map(h => {
      const speaker = h.speaker ? `${h.speaker}：` : 'ナレーション：';
      const choicePart = h.choice ? `\n  → プレイヤーの選択：「${h.choice}」` : '';
      return `[Ch.${h.chapter}] ${speaker}「${h.text}」${choicePart}`;
    })
    .join('\n');
}
