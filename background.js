/**
 * background.js
 * 1. 우클릭 메뉴 생성
 * 2. 일본어 번역 API 호출
 * 3. 후리가나 생성
 * 4. content.js 로 결과 전달
 * 5. 단어 저장
 * 6. Side Panel 열기
 */

console.log("background.js 실행");

// ====================================
// 익스텐션 설치 시 실행
// ====================================
chrome.runtime.onInstalled.addListener(async () => {
  await chrome.sidePanel.setOptions({
    path: "sidepanel.html",
    enabled: true,
  });

  chrome.contextMenus.create({
    id: "translate_japanese",
    title: "일본어 번역 + 후리가나",
    contexts: ["selection"],
  });

  chrome.contextMenus.create({
    id: "addToWordbook",
    title: "단어장에 저장",
    contexts: ["selection"],
  });
});

// ====================================
// 번역 함수
// ====================================
async function translateJapanese(text) {
  try {
    const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=ja|ko`;
    const response = await fetch(url);
    const data = await response.json();
    return data.responseData.translatedText;
  } catch (error) {
    console.log("번역 실패:", error);
    return "번역 실패";
  }
}

// ====================================
// 후리가나 생성 함수
// ====================================
async function getFurigana(text) {
  try {
    const url = `https://labs.goo.ne.jp/api/hiragana`;
    const response = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        app_id: "AIzaSyAbXGFeUQsXEV7c5cn6R1UH21XQp8EbZBo", // ← goo lab API 키 입력
        sentence: text,
        output_type: "hiragana",
      }),
    });
    const data = await response.json();
    return data.converted || text;
  } catch (error) {
    console.log("후리가나 실패:", error);
    return text;
  }
}

// ====================================
// 우클릭 메뉴 클릭 이벤트
// ====================================
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  // ==================================
  // 일본어 번역 메뉴
  // ==================================
  if (info.menuItemId === "translate_japanese") {
    const word = info.selectionText;
    if (!word) return;

    // 번역 + 후리가나 병렬 처리
    const [translated, furigana] = await Promise.all([
      translateJapanese(word),
      getFurigana(word),
    ]);

    // storage 저장
    chrome.storage.local.set({
      latestTranslation: { original: word, translated, furigana },
    });

    // content.js 전달 (팝업 표시용)
    chrome.tabs.sendMessage(tab.id, {
      action: "showTranslation",
      original: word,
      translated,
      furigana,
    });

    // Side Panel 열기
    try {
      if (tab?.id) {
        await chrome.sidePanel.setOptions({
          tabId: tab.id,
          path: "sidepanel.html",
          enabled: true,
        });
        await chrome.sidePanel.open({ tabId: tab.id });
      }
    } catch (error) {
      console.error("sidepanel open fail", error);
    }
  }

  // ==================================
  // 단어 저장 메뉴
  // ==================================
  if (info.menuItemId === "addToWordbook") {
    const word = info.selectionText;
    if (!word) return;

    const [translated, furigana] = await Promise.all([
      translateJapanese(word),
      getFurigana(word),
    ]);

    saveWord(word, translated, furigana, tab.url);
  }
});

// ====================================
// 단어 저장 함수
// ====================================
function saveWord(word, translated, furigana, url) {
  chrome.storage.local.get("words", (result) => {
    const words = result.words || [];

    // 중복 체크
    const exists = words.some((item) => item.text === word);
    if (exists) {
      chrome.notifications.create({
        type: "basic",
        iconUrl: "icons/icon16.png",
        title: "중복 단어",
        message: `"${word}" 는 이미 저장되어 있습니다.`,
      });
      return;
    }

    const newWord = {
      id: Date.now(),
      text: word,
      translated: translated,
      furigana: furigana,
      url: url,
      date: new Date().toLocaleDateString("ko-KR"),
    };

    words.unshift(newWord);

    chrome.storage.local.set({ words }, () => {
      chrome.notifications.create({
        type: "basic",
        iconUrl: "icons/icon16.png",
        title: "단어장에 추가됨!",
        message: `"${word}" 가 저장되었습니다.`,
      });
    });
  });
}
