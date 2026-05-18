/**
 * 일본어 초급 단어장 크롬 익스텐션 - background.js (Service Worker)
 * * 주요 역할:
 * 1. 브라우저 우클릭 컨텍스트 메뉴 생성 (일본어 텍스트 선택 시)
 * 2. 메뉴 클릭 시 가상의 번역/독음 API를 연동하여 데이터 가공
 * 3. 현재 탭의 content.js로 가공된 데이터 전송 및 로컬 스토리지 저장
 */

// 1. 익스텐션 설치 시 우클릭 메뉴 생성
chrome.runtime.onInstalled.addListener(() => {
  chrome.contextMenus.create({
    id: "add_japanese_voca",
    title: "초급 단어장에 추가: '%s'",
    contexts: ["selection"], // 텍스트를 블록 지정(드래그)했을 때만 나타남
  });
});

// 2. 우클릭 메뉴 클릭 이벤트 리스너
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "add_japanese_voca" && info.selectionText) {
    const selectedText = info.selectionText.trim();

    // [보안/예외 처리] 영문/한글만 있거나 너무 긴 문장은 필터링 (필요시 추가)
    try {
      // 3. 초급자용 데이터 가공 (원문, 뜻, 독음)
      // 실제 프로젝트에서는 외부 API(구글 번역, 파파고, Kuroshiro 형태소 분석기 등)를 호출해야 합니다.
      const processedData = await fetchWordData(selectedText);

      // 4. chrome.storage.local에 데이터 저장 및 현재 탭(content.js)으로 메시지 전송
      await saveAndNotify(tab.id, processedData);
    } catch (error) {
      console.error("단어 처리 중 오류 발생:", error);
    }
  }
});

/**
 * 외부 API 연동을 모킹(Mocking)한 함수
 * 실제 개발 시에는 fetch() 등을 이용해 외부 번역 및 형태소 분석 API를 호출합니다.
 */
async function fetchWordData(word) {
  // 예시 데이터를 반환하는 가상 로직 (개발 프레임워크 제공용)
  // 실제 운영 환경에서는 일본어 형태소 분석을 통해 한자 위에 붙을 요미가나를
  // 정확히 분리해야 합니다.
  let reading = "독음 샘플";
  let meaning = "번역 뜻 샘플";

  // 간단한 테스트용 조건 분기 (개발 편의성 제공)
  if (word.includes("日本語")) {
    reading = "にほんご";
    meaning = "일본어";
  } else if (word.includes("勉強")) {
    reading = "べんきょう";
    meaning = "공부";
  } else if (word.includes("楽しい")) {
    reading = "たのしい";
    meaning = "즐겁다";
  } else {
    // API 미연동 상태일 때의 기본값 기본 서포트
    reading = word;
    meaning = "초급 단어장 API를 연동해 주세요.";
  }

  return {
    id: Date.now(), // 타임스탬프를 고유 ID로 사용
    word: word,
    reading: reading,
    meaning: meaning,
    date: new Date().toISOString().split("T")[0], // YYYY-MM-DD 형식
  };
}

/**
 * 데이터를 chrome.storage에 안전하게 저장하고, content.js로 UI 업데이트 명령을 보냄
 */
async function saveAndNotify(tabId, newWord) {
  // 1. 기존 저장된 단어 리스트 불러오기
  chrome.storage.local.get({ jpVocaList: [] }, (result) => {
    const currentList = result.jpVocaList;

    // 중복 단어 방지 로직 (선택 사항)
    const isDuplicate = currentList.some((item) => item.word === newWord.word);
    if (!isDuplicate) {
      currentList.unshift(newWord); // 최신 단어를 가장 앞으로

      // 2. 스토리지 갱신
      chrome.storage.local.set({ jpVocaList: currentList }, () => {
        console.log("단어 저장 완료:", newWord);

        // 3. content.js 활성화 탭에 메시지를 보내 슬라이드 UI를 열고 리스트를 새로고침하게 함
        chrome.tabs.sendMessage(
          tabId,
          {
            action: "OPEN_SLIDE_MENU",
            data: currentList,
            newWord: newWord,
          },
          (response) => {
            // 수신 확인용 예외 처리
            if (chrome.runtime.lastError) {
              console.log(
                "콘텐츠 스크립트가 아직 로드되지 않았거나 해당 페이지에서 실행할 수 없습니다.",
              );
            }
          },
        );
      });
    } else {
      // 이미 존재하는 단어라면 슬라이드 메뉴만 열어줌
      chrome.tabs.sendMessage(
        tabId,
        {
          action: "OPEN_SLIDE_MENU",
          data: currentList,
          message: "이미 저장된 단어입니다.",
        },
        () => {
          if (chrome.runtime.lastError) {
          }
        },
      );
    }
  });
}

// background.js 핵심 구현 설명
// Manifest V3 규격 반영: 서비스 워커 기반으로 작동하며 백그라운드 리소스를
// 효율적으로 관리합니다.

// 우클릭 컨텍스트 메뉴 제어: 사용자가 웹페이지에서 일본어 텍스트를
// 드래그(블록 지정)했을 때만 "초급 단어장에 추가: '%s'"라는
// 우클릭 메뉴가 동적으로 생성되도록 설정했습니다.

// 가상 API 데이터 가공: 실제 외부 번역기나 일본어 형태소 분석
// API(Kuroshiro 등)를 연결할 수 있는 fetchWordData() 인터페이스 함수를
// 구축해 두었습니다. (테스트용으로 日本語, 勉強, 楽しい를 드래그하면
// 실제 요미가나와 뜻이 매핑되도록 샘플 예외 로직이 포함되어 있습니다.)

// chrome.storage.local 연동: 중복된 단어가 아니라면 최신순(unshift)으로
// 브라우저 로컬 저장소에 누적 저장합니다.

// 양방향 메시징 탭 통신: 데이터 저장이 성공하면 현재 사용자가 보고 있는
// 활성화된 탭의 content.js로 chrome.tabs.sendMessage를 보내
// 슬라이드 메뉴 UI를 즉시 열고 리스트를 갱신하도록 신호를 보냅니다.

// 이 파일을 익스텐션 루트 폴더에 넣고 manifest.json에서
// "background": { "service_worker": "background.js" }로 지정하여
// 빌드하시면 됩니다.
