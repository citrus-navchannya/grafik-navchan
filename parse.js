// Розбір двох вкладок графіка навчань: "Онлайн навчання 2026" і "ТЕСТУВАННЯ"
const UAM=['січ','лют','бер','квіт','трав','черв','лип','серп','вер','жовт','лист','груд'];
const pad=n=>String(n).padStart(2,'0');
const splitL=v=>{v=String(v??'');const i=v.indexOf('\u0001');return i<0?[v.trim(),'']:[v.slice(0,i).trim(),v.slice(i+1).trim()]};
const txt=v=>splitL(v)[0];
const urlOf=v=>{const [t,l]=splitL(v);if(l)return l;const m=t.match(/https?:\/\/\S+/);return m?m[0]:''};
const clean=v=>txt(v).replace(/\s+/g,' ').replace(/"([^"]*)"/g,'«$1»').replace(/"/g,'').trim();
function monthIdx(s){s=String(s||'').toLowerCase();return UAM.findIndex(m=>s.startsWith(m))}
function mkYear(){let ly=null,lm=null;return (d,mo,y,hintM)=>{
  if(y){y=+y;if(y<100)y+=2000}
  else{y=ly??new Date().getFullYear();if(lm!=null&&mo<lm-6)y++;if(lm!=null&&mo>lm+6)y--}
  ly=y;lm=mo;return y+'-'+pad(mo+1)+'-'+pad(d)}}
function pDate(s,yr){s=txt(s);let m=s.match(/^(\d{1,2})(?:-\d{1,2})?[./](\d{1,2})(?:[./](\d{2,4}))?/);if(!m)return '';
  const d=+m[1],mo=+m[2]-1;if(mo<0||mo>11||d<1||d>31)return '';return yr(d,mo,m[3])}
// Період: "15 - 30.11", "15-30.11", "15.11 - 30.11", "28.11 - 05.12.2026"
function pRange(s,yr){const t=txt(s).replace(/^(з|с|від|от)\s+/i,'').replace(/\s+(по|до)\s+/i,' - ');
  const k=t.match(/^(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?\s*[-–—]\s*(\d{1,2})(?![./\d])/);
  if(k){const mo=+k[2]-1,d1=+k[1],d2=+k[4];if(mo<0||mo>11||d1<1||d2<1||d1>31||d2>31)return {s:'',e:''};const e=yr(d2,mo,k[3]);const s0=e.slice(0,8)+pad(d1);return s0<=e?{s:s0,e}:{s:e,e:s0}}
  const m=t.match(/^(\d{1,2})(?:[./](\d{1,2})(?:[./](\d{2,4}))?)?\s*[-–—]\s*(\d{1,2})[./](\d{1,2})(?:[./](\d{2,4}))?/);
  if(!m){const d=pDate(t,yr);return {s:d,e:d}}
  const d1=+m[1],d2=+m[4],m2=+m[5]-1,m1=m[2]?+m[2]-1:m2;if(m2<0||m2>11||m1<0||m1>11||d1<1||d1>31||d2<1||d2>31)return {s:'',e:''};
  const e=yr(d2,m2,m[6]);let y=+e.slice(0,4);if(m[3]){y=+m[3];if(y<100)y+=2000}else if(m1>m2)y--;
  const s0=y+'-'+pad(m1+1)+'-'+pad(d1);return s0<=e?{s:s0,e}:{s:e,e:s0}}
function pTime(s){s=txt(s);const a=[...s.matchAll(/(\d{1,2})[:.](\d{2})/g)];return [a[0]?pad(a[0][1])+':'+a[0][2]:'',a[1]?pad(a[1][1])+':'+a[1][2]:'']}
function findHdr(rows,need){return rows.findIndex(r=>need.every(re=>r.some(c=>re.test(txt(c).toLowerCase()))))}
function colMap(h,spec){const m={};h.forEach((c,i)=>{c=txt(c).toLowerCase().replace(/\s+/g,' ');for(const [k,re] of spec)if(!(k in m)&&re.test(c)){m[k]=i;break}});return m}
function kindOf(t){t=t.toLowerCase();if(/атестац/.test(t))return 'Атестація';if(/радіошоу|радиошоу/.test(t))return 'Радіошоу';if(/вебінар|вебинар/.test(t))return 'Вебінар';if(/тест/.test(t))return 'Тест';if(/тренінг|тренинг/.test(t))return 'Тренінг';return 'Вебінар'}
function impOf(s){s=txt(s).toLowerCase();if(!s)return 0;const kpi=/[кk][рp][іi1]/i.test(s);if(/не\s*в+пли/.test(s))return 1;if(/директор/.test(s)&&kpi)return 4;if(kpi)return 3;if(/впли/.test(s))return 2;return 0}
function parseTrainings(rows){
  const hi=findHdr(rows,[/^дата$/,/^тема/]);if(hi<0)throw new Error('Не знайшов заголовки «Дата» і «Тема» у вкладці тренінгів');
  const m=colMap(rows[hi],[['month',/місяць/],['date',/^дата$/],['imp',/важлив/],['title',/^тема/],['type',/^тип$/],['aud',/для кого/],['reg',/регіон/],['time',/^час/],['org',/(кто|хто) проводит/],['trainer',/тренер/],['link',/підключен/],['reg2',/реєстрац|посилання \//],['note',/примітк/]]);
  const yr=mkYear(),out=[];
  for(const r of rows.slice(hi+1)){const g=k=>k in m?r[m[k]]??'':'';
    const title=clean(g('title'));const rg=pRange(g('date'),yr),date=rg.s;if(!date||!title)continue;
    if(/^(одеса|запоріжжя|львів|київ|дніпро|харків)$/i.test(title))continue;
    const [start,end]=pTime(g('time'));
    const tp=txt(g('type'));out.push({kind:/^(Вебінар|Тренінг|Радіошоу|Атестація|Тест)$/i.test(tp)?tp[0].toUpperCase()+tp.slice(1).toLowerCase():kindOf(title),date,end_date:rg.e,start,end,title,imp:impOf(g('imp')),star:/⭐|★/.test(txt(g('imp'))),impText:txt(g('imp')).replace(/⭐️?/g,'').trim(),
      aud:txt(g('aud')),org:txt(g('org')),trainer:txt(g('trainer')),link:urlOf(g('link'))||urlOf(g('reg2')),linkText:txt(g('reg2'))||txt(g('link')),note:txt(g('note'))})}
  return out}
function parseTests(rows){
  const hi=findHdr(rows,[/тематика/,/старт/]);if(hi<0)throw new Error('Не знайшов заголовки «Тематика» і «Старт тестування» у вкладці тестів');
  const m=colMap(rows[hi],[['month',/місяць/],['title',/тематика/],['start',/старт/],['end',/кінцев|термін/],['format',/формат/],['cat',/категор/],['dur',/час/],['aud',/для кого/],['res',/успішн/]]);
  const yr=mkYear(),out=[];
  for(const r of rows.slice(hi+1)){const g=k=>k in m?r[m[k]]??'':'';
    const title=clean(g('title'));if(!title)continue;
    let s=pDate(g('start'),yr),e=pDate(g('end'),yr);if(!s&&!e)continue;s=s||e;e=e||s;if(e<s){const y=+e.slice(0,4)+1;e=y+e.slice(4)}
    let dur=txt(g('dur'));if(/^\d+$/.test(dur))dur+=' хв';
    out.push({kind:'Тест',date:s,end_date:e,start:'',end:'',title,imp:/атестац/i.test(txt(g('res'))+txt(g('cat')))?3:2,impText:txt(g('res')),
      aud:txt(g('aud')),org:txt(g('format')),trainer:'',cat:txt(g('cat')),dur,link:'',linkText:'',note:/^\d+\/\d+$/.test(txt(g('res')))?'Пройшли: '+txt(g('res')):''})}
  return out}
if(typeof module!=='undefined')module.exports={parseTrainings,parseTests};
