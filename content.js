/**
 * content.js
 * 1. background.js 메시지 수신
 * 2. 번역 결과 팝업 표시
 * 3. 팝업 닫기
 */

console.log("content.js 실행");

// ====================================
// 팝업 요소 생성
// ====================================
let popupEl = null;

function createPopup() {
  if (popupEl) popupEl.remove();

  popupEl = document.createElement("div");
  popupEl.id = "jp-translate-popup";
  popupEl.style.cssText = `
    position: fixed;
    z-index: 2147483647;
    top: 20px;
    right: 20px;
    background: #1a1a2e;
    color: #eee;
    border: 1px solid #e94560;
    border-radius: 12px;
    padding: 16px 20px;
    font-family: 'Noto Sans KR', sans-serif;
    font-size: 14px;
    line-height: 1.8;
    min-width: 240px;
    max-width: 340px;
    box-shadow: 0 8px 32px rgba(233,69,96,0.25);
    animation: jpFadeIn 0.2s ease;
  `;

  // 애니메이션 스타일
  const style = document.createElement("style");
  style.textContent = `
    @keyframes jpFadeIn {
      from { opacity: 0; transform: translateY(-8px); }
      to   { opacity: 1; transform: translateY(0); }
    }
  `;
  document.head.appendChild(style);

  document.body.appendChild(popupEl);
  return popupEl;
}

// ====================================
// 번역 결과 표시
// ====================================
function showTranslationPopup(original, translated, furigana) {
  const popup = createPopup();

  popup.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:10px;">
      <span style="color:#e94560; font-weight:700; font-size:13px;">🇯🇵 번역 결과</span>
      <button id="jp-popup-close" style="
        background:none; border:none; color:#aaa;
        cursor:pointer; font-size:18px; line-height:1; padding:0;
      ">×</button>
    </div>
    <div style="margin-bottom:6px;">
      <span style="color:#aaa; font-size:12px;">원문</span><br>
      <span style="font-size:16px; font-weight:600;">${original}</span>
    </div>
    <div style="margin-bottom:6px;">
      <span style="color:#aaa; font-size:12px;">후리가나</span><br>
      <span style="font-size:13px; color:#a8d8ea;">${furigana}</span>
    </div>
    <div>
      <span style="color:#aaa; font-size:12px;">뜻</span><br>
      <span style="font-size:14px; color:#f8f8f8;">${translated}</span>
    </div>
  `;

  // 닫기 버튼
  document.getElementById("jp-popup-close").addEventListener("click", () => {
    popup.remove();
    popupEl = null;
  });

  // 3초 후 자동 닫기
  setTimeout(() => {
    if (popupEl) {
      popupEl.remove();
      popupEl = null;
    }
  }, 5000);
}

// ====================================
// background.js 메시지 수신
// ====================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {

  // 번역 결과 표시
  if (message.action === "showTranslation") {
    showTranslationPopup(
      message.original,
      message.translated,
      message.furigana
    );
    sendResponse({ success: true });
  }

  // 선택된 단어 반환 (하위 호환)
  if (message.action === "getWord" || message.action === "highlightText") {
    const selected = window.getSelection()?.toString().trim();
    if (selected) {
      sendResponse({ success: true, word: selected });
    } else {
      sendResponse({ success: false });
    }
  }

  return true; // 비동기 응답 허용
});
