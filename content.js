/**
 * content.js
 * 1. background.js 메시지 수신
 * 2. 번역 결과 팝업 표시 (후리가나, 한국어 발음, 로마자, 뜻)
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
    line-height: 1.6;
    min-width: 260px;
    max-width: 360px;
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
function showTranslationPopup(
  original,
  translated,
  furigana,
  romaji,
  koreanPron,
) {
  const popup = createPopup();

  popup.innerHTML = `
    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:12px; border-bottom:1px solid #334; padding-bottom:6px;">
      <span style="color:#e94560; font-weight:700; font-size:13px;">🇯🇵 일본어 분석 결과</span>
      <button id="jp-popup-close" style="
        background:none; border:none; color:#aaa;
        cursor:pointer; font-size:18px; line-height:1; padding:0;
      ">×</button>
    </div>
    <div style="margin-bottom:8px;">
      <span style="color:#aaa; font-size:11px; font-weight:600;">원문</span><br>
      <span style="font-size:18px; font-weight:700; color:#fff;">${original}</span>
    </div>
    <div style="margin-bottom:6px;">
      <span style="color:#aaa; font-size:11px; font-weight:600;">후리가나 (히라가나)</span><br>
      <span style="font-size:13px; color:#a8d8ea; font-weight:500;">${furigana}</span>
    </div>
    <div style="margin-bottom:6px; display:flex; gap:15px;">
      <div>
        <span style="color:#aaa; font-size:11px; font-weight:600;">한국어 발음</span><br>
        <span style="font-size:13px; color:#ffbcbc; font-weight:600;">[ ${koreanPron} ]</span>
      </div>
      <div>
        <span style="color:#aaa; font-size:11px; font-weight:600;">로마자 발음</span><br>
        <span style="font-size:12px; color:#ccc; font-style:italic;">${romaji}</span>
      </div>
    </div>
    <div style="margin-top:8px; padding-top:6px; border-top:1px dashed #334;">
      <span style="color:#aaa; font-size:11px; font-weight:600;">뜻</span><br>
      <span style="font-size:15px; color:#f8f8f8; font-weight:600;">${translated}</span>
    </div>
  `;

  // 닫기 버튼 이벤트 등록
  document.getElementById("jp-popup-close").addEventListener("click", () => {
    popup.remove();
    popupEl = null;
  });

  // 5초 후 자동 닫기
  setTimeout(() => {
    if (popupEl === popup) {
      popup.remove();
      popupEl = null;
    }
  }, 5000);
}

// ====================================
// background.js 메시지 수신
// ====================================
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  // 번역 결과 표시 (romaji, koreanPron 매개변수 확장 반영)
  if (message.action === "showTranslation") {
    showTranslationPopup(
      message.original,
      message.translated,
      message.furigana,
      message.romaji,
      message.koreanPron,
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
