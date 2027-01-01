// 두 판이 함께 쓰는 기사 상세 창: 가로 본문, 역주, 원본 대조
const PG=Math.min(8,Math.max(1,+new URLSearchParams(location.search).get('p')||1));
const SCAN='https://thumb.wikimedia.org/wikipedia/commons/thumb/5/5e/CNTS-00099078350_%E6%9C%9D%E9%AE%AE%E6%96%B0%E8%81%9E_1927-01-03.pdf/page'+PG+'-1920px-CNTS-00099078350_%E6%9C%9D%E9%AE%AE%E6%96%B0%E8%81%9E_1927-01-03.pdf.jpg';window.P1=[];window.ROWS=[];document.write('<script src="p'+PG+'-ko.js"><\/script>');document.title=PG+'면 · '+document.title;
const el=(t,c,x)=>{const e=document.createElement(t);if(c)e.className=c;if(x!=null)e.textContent=x;return e};
// 이 면에 쓰인 글자. 글꼴을 배치 전에 모두 불러오는 데 쓴다
const allText=()=>[...new Set('가조선신문도표봉도'+P1.map(a=>a.h.map(h=>h.ko).join('')+(a.body||'')+(a.extra||'')).join(''))].join('');
// 위쪽 막대: 면 고르기. 판을 바꿔도 보던 면을 유지한다
{const n=document.getElementById('pg'),f=location.pathname.split('/').pop()||'overlay.html';for(let i=1;i<=8;i++){const a=el('a','',i+'면');a.href=f+'?p='+i;if(i===PG)a.setAttribute('aria-current','page');n.append(a)}for(const a of document.querySelectorAll('.bar a.ed'))a.href+='?p='+PG}
// 조의 광고 한 칸: *로 시작하는 줄이 이름(크게)
function cellLines(a){const L=a.body.split('\n'),f=L.findIndex(l=>l[0]==='*'),z=L.findLastIndex(l=>l[0]==='*'),d=el('div','ci');L.forEach((l,i)=>d.append(el('p',l[0]==='*'?'n':i>z&&L.length-z<4?'e':'',l.replace(/^\*/,''))));return d}
const panel=el('aside','panel');panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-label','기사 자세히');document.body.append(panel);
let opener;const closePanel=()=>{panel.hidden=true;opener&&opener.focus({preventScroll:true})};
addEventListener('keydown',e=>{if(e.key==='Escape'&&!panel.hidden)closePanel()});
function openPanel(a,from){opener=from;panel.replaceChildren();const x=el('button','x','×');x.setAttribute('aria-label','닫기');x.onclick=closePanel;panel.append(x,el('h2','',a.h.map(h=>h.ko.replace(/\n/g,' ')).join(' · ')));
 if(a.body)panel.append(el('p','',a.body.replace(/^\*/gm,'')));if(a.extra)panel.append(el('p','',a.extra));
 if(a.note)panel.append(el('p','note','역주　'+a.note));
 panel.append(el('p','note ja','원제　'+a.h.map(h=>h.ja).join(' / ')));
 const bs=a.hot?[a.hot]:[...a.h.map(h=>h.box),...a.boxes,a.extraBox].filter(Boolean);
 for(const b of (!a.hot&&a.boxes.length?[...new Set([...a.h.map(h=>h.box).filter(Boolean),...a.boxes])]:bs)){const[x,y,w,h]=b,r=(h*6155)/(w*4542),c=el('div','crop');c.style.width=Math.min(100,100/r*1.1)+'%';c.style.aspectRatio=1/r;const i=el('img');i.src=SCAN;i.alt='원본 부분';i.style.cssText=`width:${1e4/w}%;height:${1e4/h}%;left:${-100*x/w}%;top:${-100*y/h}%`;c.append(i);panel.append(c)}
 panel.append(el('p','note','AI가 원본을 확대해 읽고 옮긴 잠정 번역이며 사람의 검수를 거치지 않았다.'));
 panel.hidden=false;panel.scrollTop=0;x.focus()}
