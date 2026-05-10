let lastChoice = null;

async function startGame() {
  const params = new URLSearchParams(window.location.search);
  const locationId = params.get('location');
  const scenarioId = params.get('scenario');

  if (!locationId || !scenarioId) {
    window.location.href = 'index.html';
    return;
  }

  const apiKey = localStorage.getItem('if_history_api_key');
  if (!apiKey) {
    alert('APIキーが設定されていません。タイトル画面で設定してください。');
    window.location.href = 'index.html';
    return;
  }

  const res = await fetch('data/locations.json');
  const data = await res.json();
  const locationData = data.locations.find(l => l.id === locationId);
  const scenarioData = locationData?.scenarios.find(s => s.id === scenarioId);

  if (!locationData || !scenarioData) {
    alert('シナリオが見つかりません。');
    window.location.href = 'index.html';
    return;
  }

  initState(locationData, scenarioData);

  setBackground(locationId, 'day');
  showLoading(true);

  try {
    const scene = await generateOpening();
    GameState.currentScene = scene;
    showLoading(false);
    await showScene(scene, onPlayerChoice);
  } catch (err) {
    showLoading(false);
    showError(err.message);
    GameState.lastError = 'opening';
  }
}

async function onPlayerChoice(choiceText) {
  if (!choiceText) return;
  lastChoice = choiceText;

  addHistory(GameState.currentScene, choiceText);
  hideError();
  showLoading(true);
  elChoices.classList.add('hidden');

  try {
    const scene = await generateNextScene(choiceText);
    GameState.chapter = scene.chapter;
    GameState.currentScene = scene;
    showLoading(false);
    await showScene(scene, onPlayerChoice);

    if (scene.is_ending) {
      addHistory(scene, null);
    }
  } catch (err) {
    showLoading(false);
    showError(err.message);
    GameState.lastError = 'choice';
    elChoices.classList.remove('hidden');
  }
}

// リトライ
document.getElementById('btn-retry').addEventListener('click', async () => {
  hideError();
  if (GameState.lastError === 'opening') {
    showLoading(true);
    try {
      const scene = await generateOpening();
      GameState.currentScene = scene;
      showLoading(false);
      await showScene(scene, onPlayerChoice);
    } catch (err) {
      showLoading(false);
      showError(err.message);
    }
  } else if (GameState.lastError === 'choice' && lastChoice) {
    await onPlayerChoice(lastChoice);
  }
});

// タイトルへ戻る
document.getElementById('btn-title').addEventListener('click', () => {
  if (confirm('タイトル画面に戻りますか？')) window.location.href = 'index.html';
});
document.getElementById('btn-to-title').addEventListener('click', () => {
  window.location.href = 'index.html';
});

// もう一度プレイ
document.getElementById('btn-replay').addEventListener('click', () => {
  window.location.reload();
});

// 起動
startGame();
