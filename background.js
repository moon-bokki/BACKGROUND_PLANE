/**
 * background.js
 * 1. 우클릭 메뉴 생성
 * 2. 일본어 번역 API 호출
 * 3. 히라가나 변환
 * 4. 로마자 및 한국어 발음 변환
 * 5. content.js 로 결과 전달
 * 6. 단어 저장
 * 7. Side Panel 열기
 */

console.log("background.js 실행");

// ====================================
// 익스텐션 설치 시 실행
// ====================================
chrome.runtime.onInstalled.addListener(async () => {
  // Side Panel 설정
  await chrome.sidePanel.setOptions({
    path: "sidepanel.html",
    enabled: true,
  });

  // 번역 메뉴
  chrome.contextMenus.create({
    id: "translate_japanese",
    title: "일본어 번역 + 후리가나",
    contexts: ["selection"],
  });

  // 단어 저장 메뉴
  chrome.contextMenus.create({
    id: "addToWordbook",
    title: "단어장에 저장",
    contexts: ["selection"],
  });
});

// ====================================
// [신규] 한자 → 로마자 변환 (메인 함수)
// convertToHiragana(API) → hiraToRomaji 를 연결
// ====================================
async function kanjiToRomaji(text) {
  try {
    const hiragana = await convertToHiragana(text); // goo API로 한자 → 히라가나
    const romaji = hiraToRomaji(hiragana); // 히라가나 → 로마자
    return { hiragana, romaji };
  } catch (error) {
    console.log("한자→로마자 변환 실패:", error);
    return { hiragana: text, romaji: text };
  }
}

// ====================================
// 일본어 → 한국어 번역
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
// 일본어 → 히라가나 변환
// ====================================
async function convertToHiragana(text) {
  try {
    const response = await fetch("https://labs.goo.ne.jp/api/hiragana", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        app_id: "AIzaSyALWxm7LYwIerxxUkX14KqCynlTJ1W-3GU", // goo API 키 입력
        sentence: text,
        output_type: "hiragana",
      }),
    });

    const data = await response.json();

    return data.converted || text;
  } catch (error) {
    console.log("히라가나 변환 실패:", error);
    return text;
  }
}

// ====================================
// 히라가나 → 한국어 발음 변환 (추가된 함수)
// ====================================
function hiraToKorean(hiragana) {
  const map = {
    // 기본 모음
    あ: "아",
    い: "이",
    う: "우",
    え: "에",
    お: "오",
    // 청음
    か: "카",
    き: "키",
    く: "쿠",
    け: "케",
    こ: "코",
    さ: "사",
    し: "시",
    す: "스",
    せ: "세",
    そ: "소",
    た: "타",
    ち: "치",
    つ: "츠",
    て: "테",
    と: "토",
    な: "나",
    に: "니",
    ぬ: "누",
    ね: "네",
    の: "노",
    は: "하",
    ひ: "히",
    ふ: "후",
    へ: "헤",
    ほ: "호",
    ま: "마",
    み: "미",
    む: "무",
    め: "메",
    も: "모",
    や: "야",
    ゆ: "유",
    よ: "요",
    ら: "라",
    り: "리",
    る: "루",
    れ: "레",
    ろ: "로",
    わ: "와",
    を: "오",
    ん: "ㄴ",
    // 탁음 / 반탁음
    が: "가",
    ぎ: "기",
    ぐ: "구",
    げ: "게",
    ご: "고",
    ざ: "자",
    じ: "지",
    ず: "즈",
    ぜ: "제",
    ぞ: "조",
    だ: "다",
    ぢ: "지",
    づ: "즈",
    で: "데",
    ど: "도",
    ば: "바",
    び: "비",
    ぶ: "부",
    べ: "베",
    ぼ: "보",
    ぱ: "파",
    ぴ: "피",
    ぷ: "푸",
    ぺ: "페",
    ぽ: "포",
    // 요음 (2글자 조합)
    きゃ: "캬",
    きゅ: "큐",
    きょ: "쿄",
    しゃ: "샤",
    しゅ: "슈",
    しょ: "쇼",
    ちゃ: "챠",
    ちゅ: "츄",
    ちょ: "쵸",
    にゃ: "냐",
    にゅ: "뉴",
    にょ: "뇨",
    ひゃ: "햐",
    ひゅ: "휴",
    ひょ: "효",
    みゃ: "먀",
    みゅ: "뮤",
    みょ: "묘",
    りゃ: "랴",
    りゅ: "류",
    りょ: "료",
    ぎゃ: "갸",
    ぎゅ: "규",
    ぎょ: "교",
    じゃ: "자",
    じゅ: "쥬",
    じょ: "조",
    びゃ: "뱌",
    びゅ: "뷰",
    びょ: "뵤",
    ぴゃ: "퍄",
    ぴゅ: "퓨",
    ぴょ: "표",
  };

  let result = [];

  for (let i = 0; i < hiragana.length; i++) {
    // 1. 요음 처리 (두 글자 조합 확인)
    const twoChar = hiragana.substring(i, i + 2);
    if (map[twoChar]) {
      result.push(map[twoChar]);
      i++;
      continue;
    }

    // 2. 촉음(っ) 처리: 뒤 글자의 자음에 따라 받침(ㄱ, ㅅ, ㅂ) 추가
    if (hiragana[i] === "っ" || hiragana[i] === "ッ") {
      const nextChar = hiragana[i + 1];
      if (nextChar) {
        if ("かきくけこ".includes(nextChar)) result.push("ᆨ");
        else if ("さしすせそ".includes(nextChar)) result.push("ᆺ");
        else if ("たちつてと".includes(nextChar)) result.push("ᆺ");
        else if ("ぱぴぷぺぽ".includes(nextChar)) result.push("ᆸ");
        else result.push("ᆺ"); // 기본값
      }
      continue;
    }

    // 3. 발음(ん) 처리: 뒤 글자에 따라 받침(ㅇ, ㅁ, ㄴ) 최적화
    if (hiragana[i] === "ん") {
      const nextChar = hiragana[i + 1];
      if (nextChar) {
        if ("まみむめもばびぶべぼぱぴぷぺぽ".includes(nextChar)) {
          result.push("ㅁ");
        } else if ("かきくけこがぎぐげご".includes(nextChar)) {
          result.push("ㅇ");
        } else {
          result.push("ㄴ");
        }
      } else {
        result.push("ㄴ"); // 문장 끝일 때
      }
      continue;
    }

    // ====================================
    // 히라가나 → 로마자 변환 (버그 수정 버전)
    // ====================================
    function hiraToRomaji(hiragana) {
      const map = {
        // 기본 모음
        あ: "a",
        い: "i",
        う: "u",
        え: "e",
        お: "o",
        // 청음 (か행)
        か: "ka",
        き: "ki",
        く: "ku",
        け: "ke",
        こ: "ko",
        // 청음 (さ행)
        さ: "sa",
        し: "shi",
        す: "su",
        せ: "se",
        そ: "so",
        // 청음 (た행)
        た: "ta",
        ち: "chi",
        つ: "tsu",
        て: "te",
        と: "to",
        // 청음 (な행)
        な: "na",
        に: "ni",
        ぬ: "nu",
        ね: "ne",
        の: "no",
        // 청음 (は행)
        は: "ha",
        ひ: "hi",
        ふ: "fu",
        へ: "he",
        ほ: "ho",
        // 청음 (ま행)
        ま: "ma",
        み: "mi",
        む: "mu",
        め: "me",
        も: "mo",
        // 청음 (や행)
        や: "ya",
        ゆ: "yu",
        よ: "yo",
        // 청음 (ら행)
        ら: "ra",
        り: "ri",
        る: "ru",
        れ: "re",
        ろ: "ro",
        // 청음 (わ행)
        わ: "wa",
        を: "wo",
        ん: "n",
        // 탁음 (が행) ← 버그수정: 가→が
        が: "ga",
        ぎ: "gi",
        ぐ: "gu",
        げ: "ge",
        ご: "go",
        // 탁음 (ざ행)
        ざ: "za",
        じ: "ji",
        ず: "zu",
        ぜ: "ze",
        ぞ: "zo",
        // 탁음 (だ행)
        だ: "da",
        ぢ: "ji",
        づ: "zu",
        で: "de",
        ど: "do",
        // 탁음 (ば행)
        ば: "ba",
        び: "bi",
        ぶ: "bu",
        べ: "be",
        ぼ: "bo",
        // 반탁음 (ぱ행)
        ぱ: "pa",
        ぴ: "pi",
        ぷ: "pu",
        ぺ: "pe",
        ぽ: "po",
        // 요음 ← 버그수정: にゃ
        きゃ: "kya",
        きゅ: "kyu",
        きょ: "kyo",
        しゃ: "sha",
        しゅ: "shu",
        しょ: "sho",
        ちゃ: "cha",
        ちゅ: "chu",
        ちょ: "cho",
        にゃ: "nya",
        にゅ: "nyu",
        にょ: "nyo", // ← 수정
        ひゃ: "hya",
        ひゅ: "hyu",
        ひょ: "hyo",
        みゃ: "mya",
        みゅ: "myu",
        みょ: "myo",
        りゃ: "rya",
        りゅ: "ryu",
        りょ: "ryo",
        ぎゃ: "gya",
        ぎゅ: "gyu",
        ぎょ: "gyo",
        じゃ: "ja",
        じゅ: "ju",
        じょ: "jo",
        びゃ: "bya",
        びゅ: "byu",
        びょ: "byo",
        ぴゃ: "pya",
        ぴゅ: "pyu",
        ぴょ: "pyo",
      };

      let result = "";

      for (let i = 0; i < hiragana.length; i++) {
        const twoChar = hiragana.substring(i, i + 2);

        // 1. 요음 처리 (2글자 우선)
        if (map[twoChar]) {
          result += map[twoChar];
          i++;
          continue;
        }

        // 2. 촉음 처리: っ / ッ (카타카나도 대응)
        if (hiragana[i] === "っ" || hiragana[i] === "ッ") {
          const nextRomaji = map[hiragana[i + 1]];
          if (nextRomaji) {
            result += nextRomaji[0]; // 다음 자음을 겹침 (예: tt, kk, ss)
          }
          continue; // っ 자체는 출력 안 함
        }

        // 3. 장음 처리: ー → 이전 모음 반복 (또는 '-'로 표기)
        if (hiragana[i] === "ー") {
          const lastVowel = result.slice(-1);
          const vowels = "aeiou";
          result += vowels.includes(lastVowel) ? lastVowel : "-";
          continue;
        }

        // 4. 일반 글자 처리
        result += map[hiragana[i]] || hiragana[i];
      }

      return result;
    }

    // 4. 일반 글자 처리
    if (map[hiragana[i]]) {
      // 이전 글자가 받침 초성 기호(ᆨ, ᆺ, ᆸ)이고 현재 글자가 완성형인 경우 결합 시도
      const current = map[hiragana[i]];
      const lastIdx = result.length - 1;

      if (lastIdx >= 0 && ["ᆨ", "ᆺ", "ᆸ"].includes(result[lastIdx])) {
        const patchim = result.pop();
        const charCode = current.charCodeAt(0);
        // 가~하 사이의 글자라면 받침 조립
        if (
          charCode >= 0xac00 &&
          charCode <= 0xd7a3 &&
          (charCode - 0xac00) % 28 === 0
        ) {
          const offset = patchim === "ᆨ" ? 1 : patchim === "ᆸ" ? 17 : 19; // 종성인덱스 (ㄱ=1, ㅂ=17, ㅅ=19)
          result.push(String.fromCharCode(charCode + offset));
        } else {
          result.push(patchim);
          result.push(current);
        }
      } else {
        result.push(current);
      }
    } else {
      result.push(hiragana[i]); // 매핑 안 되는 문자는 그대로 유지 (장음 기호 'ー' 등)
    }
  }

  // 글자 배열을 하나의 문자열로 결합
  let finalStr = result.join("");

  // 5. 간단한 자음 동화 및 발음 교정 (ㄴ -> ㅁ, ㅇ 받침 결합)
  finalStr = finalStr.replace(/ㄴ(?=[마미무메모바비ぶ베보파피푸페포])/g, "ㅁ");
  finalStr = finalStr.replace(/ㄴ(?=[카키쿠케코가기구게고])/g, "ㅇ");

  return finalStr;
}

// ====================================
// 히라가나 → 로마자 변환
// ====================================
function hiraToRomaji(hiragana) {
  const map = {
    あ: "a",
    い: "i",
    う: "u",
    え: "e",
    お: "o",
    か: "ka",
    き: "ki",
    く: "ku",
    け: "ke",
    こ: "ko",
    さ: "sa",
    し: "shi",
    す: "su",
    せ: "se",
    そ: "so",
    た: "ta",
    ち: "chi",
    つ: "tsu",
    て: "te",
    と: "to",
    な: "na",
    に: "ni",
    ぬ: "nu",
    ね: "ne",
    の: "no",
    は: "ha",
    ひ: "hi",
    ふ: "fu",
    へ: "he",
    ほ: "ho",
    ま: "ma",
    み: "mi",
    む: "mu",
    め: "me",
    も: "mo",
    や: "ya",
    ゆ: "yu",
    よ: "yo",
    ら: "ra",
    り: "ri",
    る: "ru",
    れ: "re",
    ろ: "ro",
    わ: "wa",
    を: "wo",
    ん: "n",
    가: "ga",
    ぎ: "gi",
    ぐ: "gu",
    げ: "ge",
    ご: "go",
    ざ: "za",
    じ: "ji",
    ず: "zu",
    ぜ: "ze",
    ぞ: "zo",
    だ: "da",
    ぢ: "ji",
    づ: "zu",
    で: "de",
    ど: "do",
    ば: "ba",
    び: "bi",
    ぶ: "bu",
    べ: "be",
    ぼ: "bo",
    ぱ: "pa",
    ぴ: "pi",
    ぷ: "pu",
    ぺ: "pe",
    ぽ: "po",
    きゃ: "kya",
    きゅ: "kyu",
    きょ: "kyo",
    しゃ: "sha",
    しゅ: "shu",
    しょ: "sho",
    ちゃ: "cha",
    ちゅ: "chu",
    ちょ: "cho",
    niゃ: "nya",
    にゅ: "nyu",
    にょ: "nyo",
    ひゃ: "hya",
    ひゅ: "hyu",
    ひょ: "hyo",
    みゃ: "mya",
    みゅ: "myu",
    みょ: "myo",
    りゃ: "rya",
    りゅ: "ryu",
    りょ: "ryo",
    ぎゃ: "gya",
    ぎゅ: "gyu",
    ぎょ: "gyo",
    じゃ: "ja",
    じゅ: "ju",
    じょ: "jo",
    びゃ: "bya",
    びゅ: "byu",
    びょ: "byo",
    ぴゃ: "pya",
    ぴゅ: "pyu",
    ぴょ: "pyo",
  };

  let result = "";

  for (let i = 0; i < hiragana.length; i++) {
    const twoChar = hiragana.substring(i, i + 2);

    if (map[twoChar]) {
      result += map[twoChar];
      i++;
      continue;
    }

    if (hiragana[i] === "っ") {
      const next = map[hiragana[i + 1]];
      if (next) {
        result += next[0];
      }
      continue;
    }

    result += map[hiragana[i]] || hiragana[i];
  }

  return result;
}

// ====================================
// 우클릭 메뉴 클릭 이벤트
// ====================================
chrome.contextMenus.onClicked.addListener(async (info, tab) => {
  if (info.menuItemId === "translate_japanese") {
    const word = info.selectionText;
    if (!word) return;

    const [translated, furigana] = await Promise.all([
      translateJapanese(word),
      convertToHiragana(word),
    ]);

    const romaji = hiraToRomaji(furigana);
    const koreanPron = hiraToKorean(furigana); // 한국어 발음 변환 적용

    // storage 저장 (koreanPron 추가)
    chrome.storage.local.set({
      latestTranslation: {
        original: word,
        translated,
        furigana,
        romaji,
        koreanPron,
      },
    });

    // content.js 전달 (koreanPron 추가)
    chrome.tabs.sendMessage(tab.id, {
      action: "showTranslation",
      original: word,
      translated,
      furigana,
      romaji,
      koreanPron,
    });

    // Side Panel 열기
    try {
      if (tab?.id) {
        await chrome.sidePanel.setOptions({
          tabId: tab.id,
          path: "sidepanel.html",
          enabled: true,
        });

        await chrome.sidePanel.open({
          tabId: tab.id,
        });
      }
    } catch (error) {
      console.error("sidepanel open fail", error);
    }
  }

  if (info.menuItemId === "addToWordbook") {
    const word = info.selectionText;
    if (!word) return;

    const [translated, furigana] = await Promise.all([
      translateJapanese(word),
      convertToHiragana(word),
    ]);

    const romaji = hiraToRomaji(furigana);
    const koreanPron = hiraToKorean(furigana); // 한국어 발음 변환 적용

    saveWord(word, translated, furigana, romaji, koreanPron, tab.url);
  }
});

// ====================================
// 단어 저장 함수 (koreanPron 매개변수 추가)
// ====================================
function saveWord(word, translated, furigana, romaji, koreanPron, url) {
  chrome.storage.local.get("words", (result) => {
    const words = result.words || [];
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
      translated,
      furigana,
      romaji,
      koreanPron, // 한국어 발음 저장
      url,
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
