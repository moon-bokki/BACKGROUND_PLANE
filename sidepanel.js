/**
 * sidepanel.js
 * 1. 초기 로드 시 저장된 번역 결과 + 단어장 표시
 * 2. storage 변경 감지 → 실시간 업데이트
 * 3. 단어 삭제 / 전체 삭제
 */

// ====================================
// 번역 결과 렌더링
// ====================================
function renderTranslation(data) {
  const resultEl = document.getElementById("result");

  if (!data) {
    resultEl.className = "translation-card empty";
    resultEl.innerHTML = `<p class="empty-text">텍스트를 선택 후 우클릭 → 일본어 번역</p>`;
    return;
  }

  resultEl.className = "translation-card";
  resultEl.innerHTML = `
    <label>원문</label>
    <div class="original">${data.original}</div>
    <label>후리가나</label>
    <div class="furigana">${data.furigana}</div>
    <div class="pron-container">
      <div>
        <label>한국어 발음</label>
        <div class="korean-pron">[ ${data.koreanPron || ""} ]</div>
      </div>
      <div>
        <label>로마자 표기</label>
        <div class="romaji-pron">${data.romaji || ""}</div>
      </div>
    </div>
    <label class="border-top-label">뜻</label>
    <div class="translated">${data.translated}</div>
  `;
}

// ====================================
// 단어장 렌더링
// ====================================
function renderWordbook(words) {
  const wordbookEl = document.getElementById("wordbook");
  const countEl = document.getElementById("wordCount");

  const list = words || [];
  countEl.textContent = list.length;

  if (list.length === 0) {
    wordbookEl.innerHTML = `<p class="empty-text">저장된 단어가 없습니다.</p>`;
    return;
  }

  wordbookEl.innerHTML = list
    .map(
      (item) => `
      <div class="word-item" data-id="${item.id}">
        <div class="word-info">
          <span class="word-text">${item.text}</span>
          <span class="word-furigana">${item.furigana || ""}</span>
          <div class="word-pron-row">
            <span class="word-korean-pron">[ ${item.koreanPron || ""} ]</span>
            <span class="word-romaji-pron">${item.romaji || ""}</span>
          </div>
          <span class="word-translated" title="${item.translated || ""}">${item.translated || ""}</span>
        </div>
        <div class="word-meta">
          <span class="word-date">${item.date}</span>
          <button class="delete-btn" data-id="${item.id}">삭제</button>
        </div>
      </div>
    `,
    )
    .join("");

  // 삭제 버튼 이벤트
  wordbookEl.querySelectorAll(".delete-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      deleteWord(Number(btn.dataset.id));
    });
  });
}

// ====================================
// 단어 삭제
// ====================================
function deleteWord(id) {
  chrome.storage.local.get("words", (result) => {
    const words = (result.words || []).filter((item) => item.id !== id);
    chrome.storage.local.set({ words });
  });
}

// ====================================
// 전체 삭제
// ====================================
document.getElementById("clearAll").addEventListener("click", () => {
  if (confirm("저장된 단어를 모두 삭제할까요?")) {
    chrome.storage.local.set({ words: [] });
  }
});

// ====================================
// 초기 로드
// ====================================
chrome.storage.local.get(["latestTranslation", "words"], (result) => {
  renderTranslation(result.latestTranslation);
  renderWordbook(result.words);
});

// ====================================
// storage 변경 실시간 감지
// ====================================
chrome.storage.onChanged.addListener((changes) => {
  if (changes.latestTranslation) {
    renderTranslation(changes.latestTranslation.newValue);
  }
  if (changes.words) {
    renderWordbook(changes.words.newValue);
  }
});
