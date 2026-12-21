// One source for the privacy policy: the in-app page and the public /privacy.html (App Store privacy policy URL) both render it.
export const PRIVACY_UPDATED='2026년 12월 21일';
export const PRIVACY=[
 ['한 줄 요약','Lookback은 사진과 달력을 서버로 보내지 않아요. 계정도 없고, 개인정보를 수집하거나 추적하지 않아요.'],
 ['수집하는 정보','없어요. 회원가입·로그인이 없고, 이름·연락처·기기 식별자·위치를 모으지 않아요. 분석·광고 추적 도구도 쓰지 않아요.'],
 ['사진 접근','사진 보관함 접근은 고른 달의 사진을 찍은 날짜별로 보여 주기 위해서만 써요. 접근 범위(전체·선택한 사진만)는 언제든 iPhone 설정에서 바꿀 수 있어요.'],
 ['저장 위치','고른 사진의 사본과 달력은 이 기기 안의 앱 저장 공간에만 저장돼요. 앱을 지우면 함께 지워지고, 달력은 앱에서 하나씩 지울 수도 있어요.'],
 ['기기 밖으로 나가는 경우','내가 직접 사진·영상·백업 파일을 저장하거나 공유할 때만이에요. 어디로 보낼지는 내가 고르고, Lookback은 그 내용을 받지 않아요.'],
 ['웹 버전','브라우저로 쓰는 경우에도 사진과 달력은 브라우저 안에만 저장돼요. 다만 웹사이트를 제공하는 호스팅 업체(Cloudflare)가 일반적인 접속 기록을 처리할 수 있어요.'],
 ['어린이','어린이의 정보를 따로 수집하지 않아요. 애초에 어떤 개인정보도 수집하지 않아요.'],
 ['바뀌는 경우','이 방침이 바뀌면 앱과 이 페이지에 날짜와 함께 알려 드려요.']
];
export const LICENSES=[
 ['Pretendard','© 2021 Kil Hyung-jin','SIL Open Font License 1.1','UI-FONT-LICENSE.txt'],
 ['Cormorant','© 2015 the Cormorant Project Authors','SIL Open Font License 1.1','DISPLAY-FONT-LICENSE.txt'],
 ['exifr','© Mike Kovařík','MIT License','EXIFR-LICENSE.txt'],
 ['mp4-muxer','© Vanilagy','MIT License','MP4-MUXER-LICENSE.txt'],
 ['Capacitor','© Ionic','MIT License',null]
];
export function privacyHTML(){return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lookback 개인정보 처리방침</title><style>body{margin:0;background:#151719;color:#eceae6;font:16px/1.65 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo',sans-serif}main{max-width:640px;margin:0 auto;padding:48px 24px 64px}h1{font-size:28px;margin:0 0 8px}p.date{color:#9aa1a8;margin:0 0 32px}h2{font-size:17px;margin:32px 0 8px}p{margin:0;color:#c9cdd1;word-break:keep-all}</style></head><body><main><h1>Lookback 개인정보 처리방침</h1><p class="date">시행일 ${PRIVACY_UPDATED}</p>${PRIVACY.map(([h,b])=>`<h2>${h}</h2><p>${b}</p>`).join('')}</main></body></html>`}
