// "전기게임 들어오는 법" 안내물 spec 생성기.
// node build-specs.mjs  → 같은 폴더에 a-phone.json, b-qr.json, c-card.json 을 쓴다.
// 렌더링은 electric-shorts-card 스킬의 shorts.mjs 로 한다 (README.md 참고).
import { readFileSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const qr = JSON.parse(readFileSync(join(here, 'qr-path.json'), 'utf8'));

export const GAME_URL = 'https://rnjsalstjd7096-design.github.io/electric-demon/games/';
const SHOW_URL = 'rnjsalstjd7096-design.github.io/electric-demon/games';

const qrSvg = (size) =>
  `<svg width="${size}" height="${size}" viewBox="${-qr.m} ${-qr.m} ${qr.S} ${qr.S}" shape-rendering="crispEdges" xmlns="http://www.w3.org/2000/svg"><rect x="${-qr.m}" y="${-qr.m}" width="${qr.S}" height="${qr.S}" fill="#fff"/><path d="${qr.p}" fill="#000"/></svg>`;

// 누르는 곳 표시 (빨간 동그라미 물결)
const tap = (x, y) =>
  `<circle cx="${x}" cy="${y}" r="34" fill="none" stroke="#e3202c" stroke-width="6" opacity=".45"/><circle cx="${x}" cy="${y}" r="20" fill="#e3202c" opacity=".85"/><circle cx="${x}" cy="${y}" r="8" fill="#fff"/>`;

// 휴대폰 틀 (viewBox 0 0 220 380), 화면 영역 x14~206, y30~350
const phone = (screen) =>
  `<svg viewBox="0 0 220 380" xmlns="http://www.w3.org/2000/svg"><rect x="2" y="2" width="216" height="376" rx="30" fill="#1b1b1b"/><rect x="14" y="30" width="192" height="320" rx="10" fill="#fff"/><rect x="84" y="13" width="52" height="8" rx="4" fill="#3a3a3a"/>${screen}</svg>`;

// 1번: 쇼츠 화면. 아래쪽 채널 이름을 누른다
const shortsScreen = phone(
  `<rect x="14" y="30" width="192" height="320" rx="10" fill="#2a3442"/>` +
  `<polygon points="96,150 96,200 136,175" fill="#fff" opacity=".35"/>` +
  [120, 170, 220, 270].map(y => `<circle cx="186" cy="${y}" r="10" fill="#fff" opacity=".55"/>`).join('') +
  `<rect x="22" y="282" width="164" height="42" rx="21" fill="#fff03a"/>` +
  `<circle cx="44" cy="303" r="14" fill="#7a5a3a"/><text x="64" y="310" font-size="18" font-weight="900" fill="#151515">전기기사단장</text>` +
  `<rect x="24" y="332" width="120" height="8" rx="4" fill="#fff" opacity=".4"/>` +
  tap(44, 303));

// 2번: 채널 화면에서 '…외 링크 2개'를 누르면 아래에서 '링크' 창이 올라온다. 그 안의 '전기게임 바로가기'를 누른다
const channelScreen = phone(
  `<rect x="14" y="30" width="192" height="320" rx="10" fill="#0f0f0f"/>` +
  `<rect x="22" y="40" width="176" height="40" rx="6" fill="#3a2350"/>` +
  `<circle cx="44" cy="106" r="18" fill="#7a5a3a"/><text x="70" y="104" font-size="15" font-weight="900" fill="#fff">전기기사단장</text>` +
  `<text x="70" y="122" font-size="10" fill="#aaa">blog.naver… 외 링크 2개</text>` +
  `<rect x="14" y="146" width="192" height="204" rx="12" fill="#262626"/>` +
  `<rect x="94" y="154" width="32" height="4" rx="2" fill="#666"/>` +
  `<text x="26" y="182" font-size="15" font-weight="900" fill="#fff">링크</text>` +
  `<text x="30" y="214" font-size="13" fill="#ddd">블로그</text>` +
  `<text x="30" y="246" font-size="13" fill="#ddd">인스타그램</text>` +
  `<rect x="20" y="266" width="180" height="40" rx="8" fill="#fff03a"/>` +
  `<text x="28" y="292" font-size="15" font-weight="900" fill="#151515">⚡전기게임 바로가기</text>` +
  tap(180, 286));

// 3번: 게임 모음 화면. 아무 게임이나 누른다
const hubScreen = phone(
  `<rect x="14" y="30" width="192" height="320" rx="10" fill="#0a1320"/>` +
  `<text x="26" y="66" font-size="19" font-weight="900" fill="#fff">⚡ 전기 <tspan fill="#f2c66d">미니게임</tspan></text>` +
  [96, 160, 224, 288].map((y, i) =>
    `<rect x="24" y="${y}" width="172" height="52" rx="10" fill="#152238" stroke="${i === 1 ? '#f2c66d' : '#2c415b'}" stroke-width="${i === 1 ? 4 : 2}"/>` +
    `<rect x="36" y="${y + 12}" width="28" height="28" rx="6" fill="${['#e9b949', '#f2c66d', '#9b59f0', '#ef8a2a'][i]}"/>` +
    `<rect x="74" y="${y + 16}" width="${[90, 104, 80, 96][i]}" height="9" rx="4" fill="#f2c66d" opacity=".85"/>` +
    `<rect x="74" y="${y + 32}" width="100" height="7" rx="3" fill="#a5b7ca" opacity=".6"/>`).join('') +
  tap(150, 186));

// 패널 안 단계 목록 (템플릿 기본 부품 대신 큰 글씨용 전용 스타일)
const stepCss = `<style>
.steps{display:flex;flex-direction:column;justify-content:space-evenly;height:100%;gap:18px}
.st{display:flex;align-items:center;gap:34px;text-align:left}
.st .ph{flex:0 0 160px}
.st .ph svg{width:160px;height:auto;display:block}
.st .tx{flex:1 1 auto;display:flex;flex-direction:column;align-items:flex-start}
.st .no{display:inline-block;background:#151515;color:#fff03a;border-radius:999px;padding:2px 30px 8px;font-size:44px;font-weight:900}
.st .big{margin-top:6px;font-size:80px;font-weight:900;line-height:1.1;letter-spacing:-.03em;white-space:nowrap}
.st .sm{margin-top:6px;font-size:36px;font-weight:700;color:#333;line-height:1.3}
.ending .url{font-size:34px !important;word-break:break-all}
</style>`;
const step = (n, art, big, sm) =>
  `<div class="st" data-step="${n}"><div class="ph">${art}</div><div class="tx"><span class="no">${n}번</span><div class="big">${big}</div><div class="sm">${sm}</div></div></div>`;

const ending = { blog: '⚡ 전기 미니게임 모음', url: SHOW_URL };

// A. 휴대폰으로 유튜브를 보는 사람용 (QR을 찍을 수 없는 경우)
const a = {
  top: [{ text: '{c:전기게임} **들어오는 법**', size: 0.82 }, { text: '{y:채널에 바로가기가 있어요}', size: 0.62 }],
  figure_html: stepCss + `<div class="steps">` +
    step(1, shortsScreen, '<span class="r">채널 들어오기</span>', '영상 아래<br>‘전기기사단장’을 누르세요') +
    step(2, channelScreen, '<span class="r">바로가기</span>', '채널에서 ‘링크’를 누르고<br>‘전기게임 바로가기’를 누르세요') +
    step(3, hubScreen, '<span class="r">골라서 하기</span>', '게임이 여러 개 나와요<br>하고 싶은 걸 누르면 끝') +
    `</div>`,
  bottom: ['설치·가입·돈 {y:전부 없어요}', '**폰만 있으면 됩니다**'],
  step_gap: 2.2,
  ending,
};

// B. TV·컴퓨터·다른 폰 화면, 종이 안내문을 보는 사람용
const qrBlock = `<div data-step="1" style="display:flex;justify-content:center"><div style="background:#fff;padding:14px;border:8px solid #151515;border-radius:24px">${qrSvg(400)}</div></div>`;
const line = (n, t) =>
  `<div data-step="${n}" style="display:flex;align-items:center;gap:22px;font-size:62px;font-weight:900;white-space:nowrap"><span style="flex:0 0 auto;display:inline-flex;align-items:center;justify-content:center;width:84px;height:84px;border-radius:50%;background:#151515;color:#fff03a;font-size:50px">${n - 1}</span><span>${t}</span></div>`;
const b = {
  top: [{ text: '{c:TV·컴퓨터}로 보면', size: 0.8 }, { text: '**QR 한 번**에 {y:바로 게임}', size: 0.8 }],
  figure_html: stepCss + `<div style="display:flex;flex-direction:column;justify-content:space-evenly;height:100%;gap:22px">` +
    qrBlock +
    `<div style="display:flex;flex-direction:column;gap:20px;align-self:center">` +
    line(2, '폰 <span class="r">카메라</span>를 켜고') +
    line(3, '이 <span class="r">네모 무늬</span>를 비추고') +
    line(4, '뜨는 <span class="r">주소</span>를 누르기') +
    `</div></div>`,
  bottom: ['카메라로 안 되면', '{y:네이버 앱 렌즈}로 찍어도 OK'],
  step_gap: 1.6,
  ending,
};

// C. 인쇄·카톡·블로그용 안내 카드 (2:3, 한 장에 두 방법)
const cardRow = (t, s) =>
  `<div style="display:flex;flex-direction:column;align-items:flex-start;text-align:left"><div style="font-size:50px;font-weight:900">${t}</div><div style="font-size:36px;font-weight:700;color:#333;line-height:1.3">${s}</div></div>`;
const c = {
  top: [{ text: '{c:전기게임} **들어오는 법**', size: 0.78 }],
  figure_html: stepCss + `<div style="display:flex;flex-direction:column;justify-content:space-evenly;height:100%;gap:24px">` +
    `<div style="display:flex;align-items:center;gap:36px"><div style="flex:0 0 auto;background:#fff;padding:10px;border:6px solid #151515;border-radius:18px">${qrSvg(420)}</div>` +
    `<div style="display:flex;flex-direction:column;gap:22px">` +
    cardRow('<span class="r">①</span> 카메라 켜기', '폰 기본 카메라') +
    cardRow('<span class="r">②</span> 네모 비추기', '왼쪽 무늬에 대기') +
    cardRow('<span class="r">③</span> 주소 누르기', '뜨는 글씨를 톡') +
    `</div></div>` +
    `<div style="border-top:4px dashed #b9b2a3"></div>` +
    `<div style="display:flex;flex-direction:column;gap:14px;align-items:flex-start;text-align:left">` +
    `<div style="font-size:44px;font-weight:900"><span class="r">카메라가 안 되면</span></div>` +
    `<div style="font-size:40px;font-weight:700;line-height:1.45">유튜브 <b>‘전기기사단장’</b> 채널 → 전기게임 바로가기<br>네이버 블로그 <b>‘전기기사단’</b> → 맨 위 공지</div>` +
    `</div></div>`,
  bottom: ['설치·가입·돈 {y:전부 없어요}'],
  ending,
};

// D. 인스타 릴스용: 쇼츠 1과 같지만 '채널' 대신 인스타 용어(계정 이름, 프로필 링크)
const d = {
  ...a,
  figure_html: stepCss + `<div class="steps">` +
    step(1, shortsScreen, '<span class="r">프로필 들어오기</span>', '영상 아래<br>계정 이름을 누르세요') +
    step(2, channelScreen, '<span class="r">바로가기</span>', '프로필의 링크를 누르고<br>‘전기게임 바로가기’를 누르세요') +
    step(3, hubScreen, '<span class="r">골라서 하기</span>', '게임이 여러 개 나와요<br>하고 싶은 걸 누르면 끝') +
    `</div>`,
};

for (const [name, spec] of Object.entries({ 'a-phone': a, 'b-qr': b, 'c-card': c, 'd-reels': d })) {
  writeFileSync(join(here, `${name}.json`), JSON.stringify(spec, null, 2));
}
console.log('specs written');
