const BG_URLS = {
  colosseum: {
    day:   'https://images.unsplash.com/photo-1552832230-c0197dd311b5?w=1920&q=80',
    night: 'https://images.unsplash.com/photo-1529154036614-a60975f5c760?w=1920&q=80',
  },
};

const elBg          = document.getElementById('bg-layer');
const elSpeaker     = document.getElementById('speaker-box');
const elText        = document.getElementById('text-box');
const elChoices     = document.getElementById('choices-area');
const elLoading     = document.getElementById('loading-area');
const elError       = document.getElementById('error-area');
const elErrorMsg    = document.getElementById('error-message');
const elEnding      = document.getElementById('ending-area');
const elHistNote    = document.getElementById('historical-note');
const elChapter     = document.getElementById('chapter-indicator');
const elLogModal    = document.getElementById('log-modal');
const elLogContent  = document.getElementById('log-content');

let typewriterAbort = null;

function setBackground(locationId, timeOfDay) {
  const urls = BG_URLS[locationId];
  if (!urls) return;
  const url = urls[timeOfDay] || urls.day;
  elBg.style.backgroundImage = `url('${url}')`;
}

function showLoading(visible) {
  elLoading.classList.toggle('visible', visible);
  elChoices.querySelectorAll('button').forEach(b => { b.disabled = visible; });
}

function showError(message) {
  elErrorMsg.textContent = message;
  elError.classList.add('visible');
}

function hideError() {
  elError.classList.remove('visible');
}

async function typewriterEffect(element, text) {
  if (typewriterAbort) typewriterAbort();

  return new Promise(resolve => {
    let i = 0;
    let done = false;
    element.textContent = '';

    const finish = () => {
      if (done) return;
      done = true;
      element.textContent = text;
      element.innerHTML = text + '<span class="cursor-hint">▼</span>';
      resolve();
    };

    typewriterAbort = finish;
    element.addEventListener('click', finish, { once: true });

    const id = setInterval(() => {
      if (done) { clearInterval(id); return; }
      element.textContent += text[i];
      i++;
      if (i >= text.length) {
        clearInterval(id);
        element.removeEventListener('click', finish);
        element.innerHTML = text + '<span class="cursor-hint">▼</span>';
        done = true;
        resolve();
      }
    }, 28);
  });
}

async function showScene(scene, onChoiceSelect) {
  hideError();
  elEnding.classList.remove('visible');
  elChoices.classList.add('hidden');
  elChoices.innerHTML = '';

  // チャプター表示
  if (scene.chapter === 0) {
    elChapter.textContent = 'オープニング';
  } else if (scene.is_ending) {
    elChapter.textContent = 'エンディング';
  } else {
    elChapter.textContent = `Chapter ${scene.chapter}`;
  }

  // 話者名
  elSpeaker.textContent = scene.speaker || '';

  // 背景
  setBackground(GameState.location.id, scene.background || 'day');

  // テキスト
  await typewriterEffect(elText, scene.text);

  // エンディング
  if (scene.is_ending) {
    if (scene.historical_note) {
      elHistNote.textContent = `📜 ${scene.historical_note}`;
    } else {
      elHistNote.textContent = '';
    }
    elEnding.classList.add('visible');
    return;
  }

  // 選択肢
  if (scene.choices && scene.choices.length > 0) {
    scene.choices.forEach(choice => {
      const btn = document.createElement('button');
      btn.className = 'choice-btn';
      btn.textContent = choice.text;
      btn.addEventListener('click', () => onChoiceSelect(choice.text));
      elChoices.appendChild(btn);
    });
    elChoices.classList.remove('hidden');
  }
}

function updateLog() {
  elLogContent.innerHTML = '';
  GameState.history.forEach(h => {
    const entry = document.createElement('div');
    entry.className = 'log-entry';
    entry.innerHTML = `
      <div class="log-speaker">${h.speaker || 'ナレーション'}</div>
      <div class="log-text">${h.text}</div>
      ${h.choice ? `<div class="log-choice">▶ 選択：「${h.choice}」</div>` : ''}
    `;
    elLogContent.appendChild(entry);
  });
}

// ログモーダル開閉
document.getElementById('btn-log').addEventListener('click', () => {
  updateLog();
  elLogModal.classList.add('visible');
});
document.getElementById('btn-close-log').addEventListener('click', () => {
  elLogModal.classList.remove('visible');
});
elLogModal.addEventListener('click', e => {
  if (e.target === elLogModal) elLogModal.classList.remove('visible');
});
