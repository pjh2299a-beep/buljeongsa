export const historyText='불정사는 전주 고덕산 자락의 한국불교태고종 사찰입니다. 예전 이름은 불광사였습니다. 사찰 안내에 따르면, 절 뒤 산의 둥근 모습이 부처님의 머리를 닮아 불정사라 부르게 되었다고 합니다. 경내에는 대웅전과 산신각, 종각이 있습니다.';
export const heritage=[
 ['전주 불정사 목조아미타여래좌상과 복장유물','1604년 조각승 현진 등이 함께 만든 불상입니다. 불상 안에 봉안한 발원문과 후령통, 묘법연화경 등이 함께 전하며, 1896년 전주에서 불상에 다시 금을 입힌 기록도 남아 있습니다.'],
 ['전주 불정사 대웅보전 목조아미타여래좌상과 복장유물','1627년 조각승 청헌이 영색·현인과 함께 만든 불상입니다. 불상 안에서 발원문, 묘법연화경, 수정, 다라니 등이 확인되어 당시 불상을 만들고 봉안한 과정을 살펴볼 수 있습니다.']
];
export function profile(data,esc) {
 const gazette='https://www.jeonbuk.go.kr/upload_data/board_data/BBS_0000017/165295286271272.pdf';
 const cards=heritage.map(([title,body],i)=>'<article class="relic" data-reveal><div class="relic-year">'+(i===0?'1604':'1627')+'<small>년 조성</small></div><div><h3>'+esc(title)+'</h3><p>'+esc(body)+'</p><a href="'+gazette+'#page='+(i===0?61:59)+'" target="_blank" rel="noopener">도보에서 실물 사진 보기 ↗</a></div></article>').join('');
 return '<section class="temple-history" data-reveal><h2>불정사의 내력과 전각</h2><p>'+esc(data.historyText??historyText)+'</p><a href="https://korean.visitkorea.or.kr/detail/ms_detail.do?cotid=7b4dbcbd-4012-4033-b779-1531d2aec729" target="_blank" rel="noopener">한국관광공사 사찰 소개 ↗</a></section>'+
 '<section class="abbot-panel" data-reveal><div><h2>주지스님 소개</h2><strong>'+esc(data.abbotName||'')+'</strong></div><p>'+esc(data.abbotGreeting?.trim()||'주지스님의 인사말을 준비하고 있습니다.')+'</p></section>'+
 '<section class="heritage-section"><h2 data-reveal>불정사의 문화유산</h2><p data-reveal>전북특별자치도 유형문화유산</p>'+cards+'</section>';
}
