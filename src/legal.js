// One source for the privacy policy: the in-app page and the public /privacy.html (App Store privacy policy URL) both render it.
export const SUPPORT_EMAIL='yongju5138@gmail.com';
export const PRIVACY_UPDATED='2026년 12월 21일';
export const PRIVACY=[
 ['한 줄 요약','Lookback은 사진과 달력을 서버로 보내지 않아요. 계정도 없고, 개인정보를 수집하거나 추적하지 않아요.'],
 ['수집하는 정보','없어요. 회원가입·로그인이 없고, 이름·연락처·기기 식별자·위치를 모으지 않아요. 분석·광고 추적 도구도 쓰지 않아요.'],
 ['사진 접근','사진 보관함 접근은 고른 달의 사진을 찍은 날짜별로 보여 주기 위해서만 써요. 접근 범위(전체·선택한 사진만)는 언제든 iPhone 설정에서 바꿀 수 있어요.'],
 ['저장 위치','고른 사진의 사본과 달력은 이 기기 안의 앱 저장 공간에만 저장돼요. 앱을 지우면 함께 지워지고, 달력은 앱에서 하나씩 지울 수도 있어요.'],
 ['기기 밖으로 나가는 경우','내가 직접 사진·영상·백업 파일을 저장하거나 공유할 때만이에요. 어디로 보낼지는 내가 고르고, Lookback은 그 내용을 받지 않아요.'],
 ['웹 버전','브라우저로 쓰는 경우에도 사진과 달력은 브라우저 안에만 저장돼요. 다만 웹사이트를 제공하는 호스팅 업체(Cloudflare)가 일반적인 접속 기록을 처리할 수 있어요.'],
 ['어린이','어린이의 정보를 따로 수집하지 않아요. 애초에 어떤 개인정보도 수집하지 않아요.'],
 ['바뀌는 경우','이 방침이 바뀌면 앱과 이 페이지에 날짜와 함께 알려 드려요.'],
 ['문의',`${SUPPORT_EMAIL}`]
];
export const PRIVACY_UPDATED_EN='December 21, 2026';
export const PRIVACY_EN=[
 ['In short','Lookback doesn’t send your photos or calendars to a server. There’s no account, and it doesn’t collect personal data or track you.'],
 ['What we collect','Nothing. There’s no sign-up or login, and Lookback doesn’t collect names, contact details, device identifiers or location. It uses no analytics or ad-tracking tools.'],
 ['Photo access','Photo library access is used only to show the photos of the month you choose, grouped by the date they were taken. You can change the access level (full or selected photos) anytime in iPhone Settings.'],
 ['Where data is stored','Copies of the photos you pick and your calendars are stored only in the app’s storage on this device. Deleting the app deletes them too, and you can delete calendars one by one in the app.'],
 ['When data leaves your device','Only when you save or share a photo, video or backup file yourself. You choose where it goes, and Lookback never receives it.'],
 ['Web version','In the browser, photos and calendars are also stored only in that browser. The hosting provider that serves the website (Cloudflare) may process standard access logs.'],
 ['Children','Lookback doesn’t collect children’s data — it doesn’t collect any personal data at all.'],
 ['Changes','If this policy changes, we’ll post the update with its date in the app and on this page.'],
 ['Contact',`${SUPPORT_EMAIL}`]
];
export const LICENSES=[
 ['Pretendard','© 2021 Kil Hyung-jin','SIL Open Font License 1.1','UI-FONT-LICENSE.txt'],
 ['Cormorant','© 2015 the Cormorant Project Authors','SIL Open Font License 1.1','DISPLAY-FONT-LICENSE.txt'],
 ['exifr','© Mike Kovařík','MIT License','EXIFR-LICENSE.txt'],
 ['mp4-muxer','© Vanilagy','MIT License','MP4-MUXER-LICENSE.txt'],
 ['Capacitor','© Ionic','MIT License',null]
];
const section=(id,lang,title,date,label,items)=>`<section id="${id}" lang="${lang}"><h1>${title}</h1><p class="date">${label} ${date}</p>${items.map(([h,b])=>`<h2>${h}</h2><p>${b}</p>`).join('')}</section>`;
export function privacyHTML(){return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lookback 개인정보 처리방침 · Privacy Policy</title><style>body{margin:0;background:#151719;color:#eceae6;font:16px/1.65 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo',sans-serif}main{max-width:640px;margin:0 auto;padding:48px 24px 64px}nav{margin:0 0 32px}nav a{color:#b4cadd;margin-right:16px}h1{font-size:28px;margin:0 0 8px}p.date{color:#9aa1a8;margin:0 0 32px}h2{font-size:17px;margin:32px 0 8px}p{margin:0;color:#c9cdd1;word-break:keep-all}section+section{margin-top:64px;padding-top:48px;border-top:1px solid #ffffff1f}</style></head><body><main><nav><a href="#ko">한국어</a><a href="#en">English</a></nav>${section('ko','ko','Lookback 개인정보 처리방침',PRIVACY_UPDATED,'시행일',PRIVACY)}${section('en','en','Lookback Privacy Policy',PRIVACY_UPDATED_EN,'Effective',PRIVACY_EN)}</main></body></html>`}

// Public support page (App Store "support URL"): what to check first, and how to reach the maker.
export const SUPPORT=[
 ['사진이 보이지 않아요','iPhone 설정 › Lookback › 사진에서 접근을 허용해 주세요. "선택한 사진만"으로 허용했다면 앱의 설정 › "보이는 사진 바꾸기"에서 사진을 더 고를 수 있어요.'],
 ['저장한 사진·영상이 사진 앱에 없어요','"사진 저장"이나 "영상 만들기" 뒤에 나오는 미리 보기에서 "저장·공유"를 누르고, 공유 메뉴에서 "이미지 저장" 또는 "비디오 저장"을 골라 주세요. 처음 한 번은 사진 추가 권한을 물어봐요.'],
 ['비율·배경·테마는 어디서 바꾸나요','달력 바로 아래 아이콘 세 개예요. 비율은 누를 때마다 3:2 → 9:16 → 4:5 → 1:1로 바로 바뀌고, 배경과 테마는 고르는 화면이 열려요.'],
 ['달력을 다른 기기로 옮길 수 있나요','달력과 고른 사진은 이 기기 안에만 저장돼요. 앱을 지우면 함께 지워지니, 완성한 달은 사진이나 영상으로 저장해 두세요.'],
 ['언어를 바꾸고 싶어요','앱의 설정 › 언어에서 기기 설정 · 한국어 · English 중에서 고를 수 있어요.']
];
export const SUPPORT_EN=[
 ['I can’t see my photos','Allow access in iPhone Settings › Lookback › Photos. If you allowed only selected photos, add more in the app under Settings › “Change Visible Photos”.'],
 ['My saved photo or video isn’t in Photos','After “Save photo” or “Make video”, tap “Save & Share” in the preview and choose “Save Image” or “Save Video” in the share menu. The first time, iOS asks to let Lookback add photos.'],
 ['Where do I change ratio, background and theme?','Use the three icons right under the calendar. Ratio switches with each tap (3:2 → 9:16 → 4:5 → 1:1); background and theme open a picker.'],
 ['Can I move my calendars to another device?','Calendars and the photos you picked are stored only on this device and are deleted with the app, so save finished months as a photo or video.'],
 ['How do I change the language?','In the app, go to Settings › Language and choose System, 한국어 or English.']
];
const supportSection=(id,lang,title,lead,faqTitle,items,contactTitle,contactBody,privacyLabel)=>`<section id="${id}" lang="${lang}"><h1>${title}</h1><p class="lead">${lead}</p><h2 class="group">${contactTitle}</h2><p>${contactBody} <a href="mailto:${SUPPORT_EMAIL}?subject=Lookback">${SUPPORT_EMAIL}</a></p><h2 class="group">${faqTitle}</h2>${items.map(([h,b])=>`<h3>${h}</h3><p>${b}</p>`).join('')}<p class="links"><a href="/privacy#${id}">${privacyLabel}</a></p></section>`;
export function supportHTML(){return `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Lookback 고객 지원 · Support</title><style>body{margin:0;background:#151719;color:#eceae6;font:16px/1.65 -apple-system,BlinkMacSystemFont,'Apple SD Gothic Neo',sans-serif}main{max-width:640px;margin:0 auto;padding:48px 24px 64px}nav{margin:0 0 32px}nav a,a{color:#b4cadd}nav a{margin-right:16px}h1{font-size:28px;margin:0 0 8px}p.lead{color:#9aa1a8;margin:0 0 32px}h2.group{font-size:13px;letter-spacing:.08em;text-transform:uppercase;color:#9aa1a8;margin:40px 0 8px}h3{font-size:17px;margin:24px 0 6px}p{margin:0;color:#c9cdd1;word-break:keep-all}p.links{margin-top:40px}section+section{margin-top:64px;padding-top:48px;border-top:1px solid #ffffff1f}</style></head><body><main><nav><a href="#ko">한국어</a><a href="#en">English</a></nav>${supportSection('ko','ko','Lookback 고객 지원','하루 한 장, 돌아보는 한 달. 사용 중 궁금한 점이나 문제가 있으면 알려 주세요.','자주 묻는 질문',SUPPORT,'문의하기','이메일로 보내 주세요. 기기 모델, iOS 버전, 문제가 보이는 화면 캡처를 함께 보내 주시면 빨리 확인할 수 있어요(개인 사진은 보내지 않아도 돼요).','개인정보 처리방침')}${supportSection('en','en','Lookback Support','Your month, one photo a day. If you have a question or run into a problem, let us know.','FAQ',SUPPORT_EN,'Contact','Email us. Including your device model, iOS version and a screenshot of the issue helps us answer faster (no need to send personal photos).','Privacy Policy')}</main></body></html>`}
