export const INTRO_KEY='sofar.intro.v3';
export function hasSeenIntro(){try{return localStorage.getItem(INTRO_KEY)==='done'}catch{return false}}
export function markIntroSeen(){try{localStorage.setItem(INTRO_KEY,'done')}catch{}}
// Three stories follow the real flow: pick photos -> stamp calendar -> play as a reel.
export const introPicks=[{day:8,tile:9,tilt:-7},{day:3,tile:7,tilt:4},{day:12,tile:8,tilt:-4},{day:6,tile:11,tilt:6}];
const steps=[
 {title:'Just pick.',body:'사진만 고르세요.\n찍은 날짜에 맞춰 달력이 알아서 채워져요.',cta:'다음'},
 {title:'Stamp it.',body:'우표 모양 사진으로 한 달을 한눈에.\n이미지 한 장으로 SNS에 바로 공유해요.',cta:'다음'},
 {title:'Play it.',body:'하루씩 채워지는 9:16 영상으로\n릴스·스토리에 바로 올려요.',cta:'내 첫 달력 만들기'}
];
const tilePosition=i=>`${(i%3)*50}% ${Math.floor(i/3)*100/3}%`;
function art(step){
 if(step===0)return `<div class="intro-pick-scene"><div class="intro-picks">${introPicks.map(p=>`<figure class="intro-pick" style="--tilt:${p.tilt}deg"><span class="intro-photo" style="background-position:${tilePosition(p.tile)}"></span><figcaption>12.${String(p.day).padStart(2,'0')}</figcaption></figure>`).join('')}</div><div class="intro-card" data-intro-calendar data-shape="square" data-set="picks"></div><svg class="intro-links" aria-hidden="true"><path class="intro-link-rings"/><path class="intro-link-lines"/><path class="intro-link-heads"/></svg></div>`;
 if(step===1)return `<div class="intro-stamp-scene"><div class="intro-card" data-intro-calendar data-shape="stamp"></div><div class="intro-big-stamp square" data-intro-stamp="stamp" data-tile="5"></div><div class="intro-big-stamp round" data-intro-stamp="cstamp" data-tile="1"></div><span class="intro-tag square">사각 우표</span><span class="intro-tag round">원형 우표</span></div>`;
 return `<div class="intro-reels"><div data-intro-calendar data-shape="square" data-background="coast"></div><span class="reels-progress" aria-hidden="true"><span class="reels-progress-fill"></span></span><span class="intro-reel-chip" aria-hidden="true"><svg viewBox="0 0 10 10"><path d="M2 1.2v7.6L8.6 5z"/></svg>9:16 릴스</span></div>`;
}
export function onboardingMarkup(step){const s=steps[step];return `<div class="intro-story intro-v4 story-${step}">${step===2?'<div class="intro-backdrop" aria-hidden="true"></div>':''}<header class="intro-header"><button data-action="intro-finish" class="text-button">건너뛰기</button></header><main class="intro-main" tabindex="-1" aria-label="So Far 소개 ${step+1}/3"><div class="intro-copy" aria-live="polite"><h1 lang="en">${s.title}</h1><p>${s.body.replaceAll('\n','<br>')}</p></div><div class="intro-art art-${step}" aria-label="달력 예시">${art(step)}<small class="example-label">예시</small></div></main><footer class="intro-footer"><nav class="intro-pagination" aria-label="소개 페이지">${steps.map((_,i)=>`<button data-action="intro-step" data-step="${i}" aria-label="소개 ${i+1}페이지" aria-current="${i===step?'step':'false'}"><span></span></button>`).join('')}</nav><div class="intro-buttons"><button class="primary" data-action="${step===2?'intro-finish':'intro-next'}">${s.cta}</button></div></footer></div>`}
