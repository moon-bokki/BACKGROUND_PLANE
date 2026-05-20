/**
 * popup.js
 * 1. 최근 번역 결과 표시
 * 2. 사이드패널 열기 버튼
 */

// ====================================
// 최근 번역 표시
// ====================================
chrome.storage.local.get("latestTranslation", (result) => {
  const data = result.latestTranslation;
  const el = document.getElementById("latestContent");

  if (!data) return;

  el.innerHTML = `
    <div class="latest-original">${data.original}</div>
    <div class="latest-furigana">${data.furigana || ""}</div>
    <div class="latest-translated">${data.translated}</div>
  `;
});

// ====================================
// 사이드패널 열기
// ====================================
document.getElementById("openPanel").addEventListener("click", async () => {
  const [tab] = await chrome.tabs.query({ active: true, currentWindow: true });

  if (tab?.id) {
    await chrome.sidePanel.setOptions({
      tabId: tab.id,
      path: "sidepanel.html",
      enabled: true,
    });
    await chrome.sidePanel.open({ tabId: tab.id });
    window.close();
  }
});
