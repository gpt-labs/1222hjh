(function (root) {
  'use strict';
  const text = x => String(x ?? '');
  const clone = x => JSON.parse(JSON.stringify(x));
  const h = x => text(x).replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
  const pad = n => String(n).padStart(2, '0');
  const today = () => {const d = new Date(); return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`;};
  const dateOK = s => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s+'T12:00:00Z')) && new Date(s+'T12:00:00Z').toISOString().slice(0,10) === s;
  const shiftDay = (s, n) => {if(!dateOK(s)) throw Error('날짜를 YYYY-MM-DD로 입력하세요.'); return new Date(Date.parse(s+'T12:00:00Z')+n*86400000).toISOString().slice(0,10);};
  const normalizeDate = v => {
    if(typeof v === 'number' && Number.isFinite(v) && v>0 && v<100000) return new Date(Date.UTC(1899,11,30)+Math.floor(v)*86400000).toISOString().slice(0,10);
    const s=text(v).trim();let parts;
    if(/^\d{8}$/.test(s))parts=[s.slice(0,4),s.slice(4,6),s.slice(6)];else{const m=s.match(/^(\d{4})([-./])(\d{1,2})\2(\d{1,2})$/);if(m)parts=[m[1],m[3],m[4]];}
    if(!parts) throw Error('날짜는 YYYY-MM-DD 또는 YYYYMMDD로 입력하세요.'); const out=`${parts[0]}-${pad(parts[1])}-${pad(parts[2])}`;
    if(!dateOK(out)) throw Error('존재하지 않는 날짜입니다.'); return out;
  };
  const number = (v, {label='숫자', min=0, max=999999999, integer=false, required=true}={}) => {
    const s=text(v).normalize('NFKC').trim(); if(!s && !required) return null;
    if(!s || !/^(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(s)) throw Error(`${label}: ${integer?(min>=1?'양의 정수':'0 이상의 정수'):'0 이상의 숫자'}를 입력하세요. 부호·지수·다른 문자는 사용할 수 없습니다.`);
    const n=Number(s.replace(/,/g,''));
    if(!Number.isFinite(n)||n<min||n>max||(integer&&!Number.isSafeInteger(n))) throw Error(`${label}: ${min.toLocaleString('ko-KR')}~${max.toLocaleString('ko-KR')}${integer?' 사이 정수':' 사이 숫자'}를 입력하세요.`);
    return n;
  };
  const amount = v => number(v,{label:'금액',min:1,max:999999999,integer:true});
  const nonnegative = v => typeof v === 'number' && Number.isFinite(v) && v>=0;
  const short = (v,max=200) => typeof v === 'string' && v.length<=max;
  const idOK = s => typeof s==='string' && /^[A-Za-z0-9_-]{1,60}$/.test(s);
  const uid = p => p+'-'+Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,8);
  const fmt = (n,d=0) => Number(n).toLocaleString('ko-KR',{maximumFractionDigits:d});
  const money = n => fmt(n)+'원';
  const sum = (xs,f=x=>x) => xs.reduce((a,x)=>a+f(x),0);
  const unique = xs => new Set(xs).size===xs.length;
  function parseCSV(input) {
    const s=text(input).replace(/^\uFEFF/,''); const rows=[]; let row=[],cell='',quoted=false,after=false;
    const pushRow=()=>{row.push(cell); if(row.some(c=>c.trim()!=='')) rows.push(row); row=[];cell='';after=false; if(rows.length>100000)throw Error('한 파일은 100,000행 이하로 불러오세요.');};
    for(let i=0;i<s.length;i++){
      const c=s[i];
      if(quoted){if(c==='"'){if(s[i+1]==='"'){cell+='"';i++;}else{quoted=false;after=true;}}else cell+=c;continue;}
      if(c==='"'){if(cell.trim()||after)throw Error('CSV 따옴표 위치를 확인하세요.');cell='';quoted=true;}
      else if(c===','){row.push(cell);cell='';after=false;}
      else if(c==='\n'||c==='\r'){if(c==='\r'&&s[i+1]==='\n')i++;pushRow();}
      else if(after){if(!/\s/.test(c))throw Error('CSV 닫는 따옴표 뒤에는 쉼표나 줄바꿈이 필요합니다.');}
      else cell+=c;
    }
    if(quoted)throw Error('CSV의 닫는 따옴표가 없습니다.'); if(cell||row.length||after)pushRow();
    if(!rows.length)throw Error('파일에 표 데이터가 없습니다.'); return rows;
  }
  const csvCell = v => {let s=text(v);if(typeof v==='string'&&/^(?:\s*[=+@-]|[\t\r\n])/.test(s))s="'"+s;return '"'+s.replace(/"/g,'""')+'"';};
  const toCSV = rows => '\uFEFF'+rows.map(r=>r.map(csvCell).join(',')).join('\r\n');
  function tableObjects(rows, required) {
    if(!Array.isArray(rows)||!rows.length)throw Error('표가 비어 있습니다.');
    const headers=rows[0].map(v=>text(v).trim());
    for(const key of required){if(headers.filter(h=>h===key).length!==1)throw Error(`열 이름 “${key}”가 한 번 있어야 합니다.`);}
    return rows.slice(1).filter(r=>r.some(v=>text(v).trim())).map((r,i)=>({row:i+2,values:Object.fromEntries(headers.map((k,j)=>[k,r[j]??'']))}));
  }
  function parseJSON(s,max=10*1024*1024) {
    if(typeof s!=='string'||s.length>max)throw Error('파일이 너무 큽니다. 10MB 이하의 백업을 선택하세요.');
    try{return JSON.parse(s,(k,v)=>{if(['__proto__','prototype','constructor'].includes(k))throw Error();return v;});}
    catch{throw Error('올바른 JSON 파일이 아닙니다. 기존 데이터는 바뀌지 않았습니다.');}
  }
  const backup = (app,data) => ({format:'worktools-backup',app,version:1,exportedAt:new Date().toISOString(),data:clone(data)});
  function restore(app,s,validate){const b=parseJSON(s);if(b?.format!=='worktools-backup'||b.app!==app||b.version!==1)throw Error('이 도구에서 만든 버전 1 백업 파일을 선택하세요.');const errors=validate(b.data);if(errors.length)throw Error('백업 데이터 확인: '+errors.slice(0,3).join(' / '));return clone(b.data);}
  const PRIVATE_PATTERN=/(?:^|\D)01[016789][ .-]?\d{3,4}[ .-]?\d{4}(?!\d)|\d(?:[ .-]?\d){9,}/;
  function validateExpense(d) {
    const errors=[];if(!d||typeof d.sample!=='boolean'||!Array.isArray(d.items)||d.items.length>50000)return ['지출 목록 형식이 올바르지 않습니다.'];
    if(!unique(d.items.map(x=>x?.id)))errors.push('지출 ID가 중복됩니다.');
    for(const [i,x] of d.items.entries())if(!x||!idOK(x.id)||!['coffee','meal','parking','transit','etc'].includes(x.cat)||!short(x.memo,120)||!dateOK(x.date)||!Number.isSafeInteger(x.amount)||x.amount<1||x.amount>999999999||!Number.isFinite(x.ts))errors.push(`${i+1}번 지출의 금액·날짜·분류를 확인하세요.`);
    if(!Number.isSafeInteger(d.budget)||d.budget<0||d.budget>999999999)errors.push('월 예산을 확인하세요.');
    return errors;
  }
  function normalizeIP(v) {
    const s=text(v).trim().toLowerCase();
    const ipv4=x=>{const p=x.split('.');if(p.length!==4||p.some(n=>!/^\d{1,3}$/.test(n)||Number(n)>255))return null;return p.map(Number).join('.');};
    if(!s.includes(':')){const ip=ipv4(s);if(!ip)throw Error('IP 주소를 확인하세요. 예: 192.168.10.21');return ip;}
    if(!/^[0-9a-f:.]+$/.test(s)||s.split('::').length>2)throw Error('IPv6 주소를 확인하세요.');
    let value=s;
    if(value.includes('.')){const pos=value.lastIndexOf(':');const tail=ipv4(value.slice(pos+1));if(!tail)throw Error('IPv6 주소의 IPv4 부분을 확인하세요.');const p=tail.split('.').map(Number);value=value.slice(0,pos+1)+((p[0]<<8)|p[1]).toString(16)+':'+((p[2]<<8)|p[3]).toString(16);}
    const halves=value.split('::'),left=halves[0]?halves[0].split(':'):[],right=halves.length===2&&halves[1]?halves[1].split(':'):[];
    if([...left,...right].some(x=>!/^[0-9a-f]{1,4}$/.test(x))||(halves.length===1&&left.length!==8)||(halves.length===2&&left.length+right.length>=8))throw Error('IPv6 주소를 확인하세요.');
    return [...left,...Array(halves.length===2?8-left.length-right.length:0).fill('0'),...right].map(x=>parseInt(x,16).toString(16)).join(':');
  }
  function normalizeMAC(v){const s=text(v).trim();if(!s)return '';if(!/^(?:[0-9a-f]{2}[:-]){5}[0-9a-f]{2}$/i.test(s))throw Error('MAC 주소는 02:AA:BB:00:10:21 형식으로 입력하세요.');return s.replace(/-/g,':').toUpperCase();}
  function validateInventory(d){
    if(!d||typeof d.sample!=='boolean'||!['hardware','software','network'].every(k=>Array.isArray(d[k])&&d[k].length<=50000))return ['대장 형식이 올바르지 않습니다.'];
    const e=[],ids=new Set(d.hardware.map(x=>x?.id));
    for(const k of ['hardware','software','network']){
      if(!unique(d[k].map(x=>x?.id)))e.push(`${k}: 관리번호 중복`);
      d[k].forEach((x,i)=>{if(!x||!idOK(x.id)){e.push(`${k} ${i+1}행 관리번호 오류`);return;}const strings=k==='hardware'?['id','kind','model','serial','department','owner','location','acquired','warranty','status','note']:k==='software'?['id','name','version','type','renewal','note']:['id','ip','vlan','mac','asset','allocation','location','status','note'];if(!strings.every(key=>short(x[key],1000)))e.push(`${x.id}: 문자 필드 형식·길이 확인`);
        if(k==='hardware'&&(!['데스크탑','노트북','모니터','기타'].includes(x.kind)||!short(x.model,120)||!x.model.trim()||!['사용중','재고','수리','폐기'].includes(x.status)||[x.acquired,x.warranty].some(v=>v&&!dateOK(v))))e.push(`${x.id}: 품목·모델·날짜·상태 확인`);
        if(k==='software'&&(!short(x.name,120)||!x.name.trim()||!['구독','영구','동시접속'].includes(x.type)||![x.owned,x.used].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=9999999)||!Array.isArray(x.assets)||x.assets.some(v=>!ids.has(v))||!unique(x.assets)||(x.renewal&&!dateOK(x.renewal))))e.push(`${x.id}: SW 수량·날짜·자산 연결 확인`);
        if(k==='network'){try{normalizeIP(x.ip);normalizeMAC(x.mac);}catch(err){e.push(`${x.id}: ${err.message}`);}if(x.asset&&!ids.has(x.asset))e.push(`${x.id}: 연결 자산이 없습니다.`);if(!['사용중','예비','점검'].includes(x.status))e.push(`${x.id}: 상태 확인`);}
      });
    }return e;
  }
  function inventoryWarnings(d,date=today()){
    const out=[],ips=new Map();
    d.network.forEach(r=>{const key=text(r.vlan).trim().toLowerCase()+'|'+normalizeIP(r.ip);ips.set(key,(ips.get(key)||0)+1);});
    const expiry=(kind,r,key)=>{if(!r[key])return;const days=Math.round((Date.parse(r[key])-Date.parse(date))/86400000);if(days<=30)out.push({kind,id:r.id,title:(kind==='hardware'?'보증':'라이선스')+(days<0?' 만료':` ${days}일 남음`),detail:r.model||r.name,tone:days<0?'bad':'warn'});};
    d.hardware.forEach(r=>{if(r.status!=='폐기')expiry('hardware',r,'warranty');if(r.status==='수리')out.push({kind:'hardware',id:r.id,title:'수리 점검',detail:r.model,tone:'warn'});});
    d.software.forEach(r=>{if(r.used>r.owned)out.push({kind:'software',id:r.id,title:'라이선스 초과',detail:`${r.name} · 사용 ${r.used} / 보유 ${r.owned}`,tone:'bad'});expiry('software',r,'renewal');});
    d.network.forEach(r=>{if(ips.get(text(r.vlan).trim().toLowerCase()+'|'+normalizeIP(r.ip))>1)out.push({kind:'network',id:r.id,title:'같은 네트워크의 IP 중복',detail:r.ip,tone:'bad'});});
    return out.sort((a,b)=>Number(b.tone==='bad')-Number(a.tone==='bad'));
  }
  const CRITERIA=[['cost','원가 절감'],['schedule','납기'],['as','A/S 인프라'],['existence','존속·실적'],['tech','기술·품질']];
  const REQS=[['entity','현지법인 보유'],['autoExp','자동화 납품 경험'],['engineers','설계·셋팅 인력'],['payment','결제조건 수용']];
  function weights(w){const vals=CRITERIA.map(([k])=>Number(w[k])||0),total=sum(vals);return Object.fromEntries(CRITERIA.map(([k],i)=>[k,total?vals[i]/total:0.2]));}
  const eligible=s=>s.verify==='검증완료'&&REQS.every(([k])=>s.req[k]==='예');
  function supplierRanking(project){const norm=weights(project.weights);return project.suppliers.map(s=>({...s,total:sum(CRITERIA,([k])=>s.scores[k]*norm[k]),eligible:eligible(s)})).sort((a,b)=>b.total-a.total||a.name.localeCompare(b.name,'ko'));}
  const planProgress=steps=>steps.length?Math.round(sum(steps,s=>s.status==='완료'?1:s.status==='진행중'?0.5:0)/steps.length*100):0;
  function validateSuppliers(d){
    if(!d||typeof d.sample!=='boolean'||!Array.isArray(d.projects)||!d.projects.length||d.projects.length>50||!d.projects.some(p=>p?.id===d.active))return ['프로젝트 형식을 확인하세요.'];
    const e=[];if(!unique(d.projects.map(p=>p?.id)))e.push('프로젝트 번호 중복');
    d.projects.forEach(p=>{if(!p||!idOK(p.id)||!short(p.name,120)||!p.name.trim()||!dateOK(p.date)||!short(p.payment,2000)||!short(p.request,4000)||!p.weights||!CRITERIA.every(([k])=>Number.isFinite(p.weights[k])&&p.weights[k]>=0&&p.weights[k]<=100)||!Array.isArray(p.suppliers)||p.suppliers.length>1000||!Array.isArray(p.steps)||p.steps.length>1000){e.push('프로젝트·가중치 형식 오류');return;}
      if(!unique(p.suppliers.map(s=>s?.id)))e.push('업체 번호 중복');
      p.suppliers.forEach(s=>{if(!s||!idOK(s.id)||!short(s.name,120)||!s.name.trim()||!['검증완료','확인필요','보류/주의'].includes(s.verify)||!s.req||!REQS.every(([k])=>['예','미확인','아니오'].includes(s.req[k]))||!s.scores||!CRITERIA.every(([k])=>Number.isInteger(s.scores[k])&&s.scores[k]>=1&&s.scores[k]<=5)||!s.evidence||!CRITERIA.every(([k])=>short(s.evidence[k],500))||!['asNote','reviewer','pros','cons','risk','paymentNote'].every(k=>short(s[k],2000))||![s.costRate,s.leadWeeks].every(v=>v===null||nonnegative(v))||(s.costRate!==null&&s.costRate>100)||(s.leadWeeks!==null&&s.leadWeeks>520)||(s.checkedDate&&!dateOK(s.checkedDate))){e.push(`${s?.name||'업체'}: 점수·절감률·납기·검증 상태 확인`);return;}if(s.verify==='검증완료'&&(!dateOK(s.checkedDate)||!s.reviewer.trim()||!s.evidence.existence.trim()))e.push(`${s.name}: 검증완료의 확인일·검토자·존속/실적 근거 확인`);});
      p.steps.forEach(s=>{if(!s||!idOK(s.id)||!short(s.title,200)||!s.title.trim()||!['예정','진행중','완료'].includes(s.status)||!['period','owner','output'].every(k=>short(s[k],2000))||(s.due&&!dateOK(s.due)))e.push('추진 단계 형식 오류');});
    });return e;
  }
  const MES_HEAD=['일자','라인','품목코드','계획','실적','불량'],SAP_HEAD=['일자','품목코드','출고','매출(천원)'];
  function importReport(rows,kind){
    return tableObjects(rows,kind==='mes'?MES_HEAD:SAP_HEAD).map(({row,values:v})=>{try{
      const r={id:uid(kind),kind,date:normalizeDate(v['일자']),code:text(v['품목코드']).trim().toUpperCase()};if(!r.code||r.code.length>80)throw Error('품목코드를 확인하세요.');
      if(kind==='mes'){r.line=text(v['라인']).trim();if(!r.line||r.line.length>80)throw Error('라인명을 확인하세요.');r.plan=number(v['계획'],{label:'계획',integer:true});r.prod=number(v['실적'],{label:'실적',integer:true});r.defect=number(v['불량'],{label:'불량',integer:true});if(r.defect>r.prod)throw Error('불량은 실적보다 많을 수 없습니다.');}
      else{r.ship=number(v['출고'],{label:'출고',integer:true});r.sales=number(v['매출(천원)'],{label:'매출(천원)',max:999999999999});if(Math.abs(r.sales*100-Math.round(r.sales*100))>0.0001)throw Error('매출은 소수 둘째 자리까지 입력하세요.');}
      return r;
    }catch(err){throw Error(`${row}행: ${err.message}`);}});
  }
  function validateReport(d){
    if(!d||!Array.isArray(d.records)||d.records.length>100000||!dateOK(d.date)||typeof d.includeDuplicates!=='boolean')return ['실적 자료 형식이 올바르지 않습니다.'];const e=[];
    if(!unique(d.records.map(x=>x?.id)))e.push('기록 번호 중복');
    const centsByDate=new Map();d.records.forEach((r,i)=>{if(!r||!idOK(r.id)||!dateOK(r.date)||!short(r.code,80)||!r.code.trim()||!['mes','sap'].includes(r.kind)){e.push(`${i+1}행 기본 정보 확인`);return;}
      if(r.kind==='mes'&&(!short(r.line,80)||!r.line.trim()||![r.plan,r.prod,r.defect].every(v=>Number.isSafeInteger(v)&&v>=0&&v<=999999999)||r.defect>r.prod))e.push(`${i+1}행: 생산·불량 수량 확인`);
      if(r.kind==='sap'&&(!Number.isSafeInteger(r.ship)||r.ship<0||r.ship>999999999||!nonnegative(r.sales)||r.sales>999999999999||Math.abs(r.sales*100-Math.round(r.sales*100))>0.0001))e.push(`${i+1}행: 출고·매출 확인`);
      if(r.kind==='sap'&&nonnegative(r.sales))centsByDate.set(r.date,(centsByDate.get(r.date)||0)+Math.round(r.sales*100));
    });if([...centsByDate.values()].some(v=>!Number.isSafeInteger(v)))e.push('일자별 매출 합계가 정확히 계산할 수 있는 범위를 넘었습니다. 자료를 나누어 처리하세요.');return e;
  }
  function reportModel(d){
    const records=d.records.filter(r=>r.date===d.date),before=d.records.filter(r=>r.date===shiftDay(d.date,-1));
    const groups=new Map(),raw=[0,0,0,0,0],seen=new Set(),duplicates=[];
    for(const r of records){const sig=JSON.stringify([r.kind,r.date,r.code,r.line??'',r.plan,r.prod,r.defect,r.ship,r.sales]);if(seen.has(sig))duplicates.push(r.id);seen.add(sig);
      const key=r.code+'|'+(r.kind==='mes'?r.line:'SAP 합계');if(!groups.has(key))groups.set(key,[r.code,r.kind==='mes'?r.line:'SAP 합계',null,null,null,null,null]);const row=groups.get(key);
      const vals=r.kind==='mes'?[[0,r.plan],[1,r.prod],[2,r.defect]]:[[3,r.ship],[4,Math.round(r.sales*100)]];
      for(const [i,v]of vals){raw[i]+=v;row[i+2]=(row[i+2]??0)+v;}
    }
    const rows=[...groups.values()].sort((a,b)=>a[0].localeCompare(b[0])||a[1].localeCompare(b[1]));
    const totals=[...raw];totals[4]/=100;rows.forEach(r=>{if(r[6]!==null)r[6]/=100;});
    const changes=[];const items=(xs,kind,k)=>{const m=new Map();xs.filter(r=>r.kind===kind).forEach(r=>m.set(r.code,(m.get(r.code)||0)+r[k]));return m;};
    for(const [kind,k,label]of [['mes','prod','생산'],['sap','ship','출고'],['sap','sales','매출']]){const cur=items(records,kind,k),prev=items(before,kind,k);for(const code of new Set([...cur.keys(),...prev.keys()])){const a=prev.get(code),b=cur.get(code);const rate=a&&b!==undefined?(b-a)/Math.abs(a)*100:null;if(rate===null||Math.abs(rate)>=10)changes.push({code,label,before:a??null,current:b??null,rate});}}
    const checks=totals.map((v,i)=>{const reported=sum(rows,r=>r[i+2]??0);return {label:['계획','생산','불량','출고','매출(천원)'][i],source:v,report:Math.round(reported*100)/100,diff:Math.round((v-reported)*100)/100};});
    const warnings=[];if(!records.some(r=>r.kind==='mes'))warnings.push('당일 MES 자료가 없습니다.');if(!records.some(r=>r.kind==='sap'))warnings.push('당일 SAP 자료가 없습니다.');if(!before.length)warnings.push('전일 자료가 없어 전일 대비를 계산할 수 없습니다.');if(duplicates.length)warnings.push(`동일 내용의 중복 의심 ${duplicates.length}행: 삭제하거나 포함 여부를 확인하세요.`);
    return {records,rows,totals,changes,checks,warnings,duplicates,ready:records.some(r=>r.kind==='mes')&&records.some(r=>r.kind==='sap')&&(!duplicates.length||d.includeDuplicates)&&checks.every(x=>x.diff===0)};
  }

  // XLSX interchange: values only, no network or third-party runtime.
  const enc=s=>new TextEncoder().encode(s),dec=b=>new TextDecoder().decode(b);
  const xml=s=>text(s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g,'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));
  const unxml=s=>text(s).replace(/&#x([0-9a-f]+);|&#(\d+);|&(amp|lt|gt|quot|apos);/gi,(_,hx,n,k)=>hx||n?String.fromCodePoint(parseInt(hx||n,hx?16:10)):({amp:'&',lt:'<',gt:'>',quot:'"',apos:"'"}[k.toLowerCase()]));
  const crcTable=Array.from({length:256},(_,i)=>{let c=i;for(let j=0;j<8;j++)c=c&1?0xedb88320^(c>>>1):c>>>1;return c>>>0;});
  const crc32=b=>{let c=0xffffffff;for(const v of b)c=crcTable[(c^v)&255]^(c>>>8);return (c^0xffffffff)>>>0;};
  function zip(files){const parts=[],central=[];let offset=0;
    for(const [name,value]of Object.entries(files)){const n=enc(name),b=typeof value==='string'?enc(value):value,c=crc32(b),local=new Uint8Array(30+n.length),v=new DataView(local.buffer);v.setUint32(0,0x04034b50,true);v.setUint16(4,20,true);v.setUint16(6,0x800,true);v.setUint32(14,c,true);v.setUint32(18,b.length,true);v.setUint32(22,b.length,true);v.setUint16(26,n.length,true);local.set(n,30);parts.push(local,b);const cd=new Uint8Array(46+n.length),w=new DataView(cd.buffer);w.setUint32(0,0x02014b50,true);w.setUint16(4,20,true);w.setUint16(6,20,true);w.setUint16(8,0x800,true);w.setUint32(16,c,true);w.setUint32(20,b.length,true);w.setUint32(24,b.length,true);w.setUint16(28,n.length,true);w.setUint32(42,offset,true);cd.set(n,46);central.push(cd);offset+=local.length+b.length;}
    const size=sum(central,x=>x.length),end=new Uint8Array(22),v=new DataView(end.buffer);v.setUint32(0,0x06054b50,true);v.setUint16(8,central.length,true);v.setUint16(10,central.length,true);v.setUint32(12,size,true);v.setUint32(16,offset,true);const out=new Uint8Array(offset+size+22);let pos=0;for(const x of [...parts,...central,end]){out.set(x,pos);pos+=x.length;}return out;
  }
  async function unzip(input){const b=input instanceof Uint8Array?input:new Uint8Array(input),v=new DataView(b.buffer,b.byteOffset,b.byteLength);let end=-1;
    for(let i=b.length-22;i>=Math.max(0,b.length-65557);i--)if(v.getUint32(i,true)===0x06054b50){end=i;break;}if(end<0)throw Error('올바른 XLSX 파일이 아닙니다.');
    const count=v.getUint16(end+10,true);if(count>2000)throw Error('XLSX 구성 파일이 너무 많습니다.');let p=v.getUint32(end+16,true),total=0;const out={};
    for(let i=0;i<count;i++){if(p+46>b.length||v.getUint32(p,true)!==0x02014b50)throw Error('XLSX 파일의 구조가 손상됐습니다.');const flags=v.getUint16(p+8,true),method=v.getUint16(p+10,true),size=v.getUint32(p+20,true),plain=v.getUint32(p+24,true),nl=v.getUint16(p+28,true),el=v.getUint16(p+30,true),cl=v.getUint16(p+32,true),offset=v.getUint32(p+42,true);const name=dec(b.slice(p+46,p+46+nl));p+=46+nl+el+cl;
      total+=plain;if(total>30*1024*1024||flags&1)throw Error('불러올 수 없는 XLSX입니다. 일반 CSV 파일로 저장해 선택하세요.');if(offset+30>b.length||v.getUint32(offset,true)!==0x04034b50)throw Error('XLSX 데이터가 손상됐습니다.');const start=offset+30+v.getUint16(offset+26,true)+v.getUint16(offset+28,true);if(start+size>b.length)throw Error('XLSX 데이터가 잘렸습니다.');const data=b.slice(start,start+size);let raw;
      if(method===0)raw=data;else if(method===8){if(typeof module!=='undefined'&&module.exports)raw=new Uint8Array(require('node:zlib').inflateRawSync(data,{maxOutputLength:30*1024*1024}));else{if(typeof DecompressionStream==='undefined')throw Error('이 브라우저는 XLSX 압축 읽기를 지원하지 않습니다. CSV를 사용하세요.');raw=new Uint8Array(await new Response(new Blob([data]).stream().pipeThrough(new DecompressionStream('deflate-raw'))).arrayBuffer());}}else throw Error('지원하지 않는 XLSX 압축입니다. CSV로 저장해 사용하세요.');
      if(raw.length!==plain||crc32(raw)!==v.getUint32(p-(46+nl+el+cl)+16,true))throw Error('XLSX 파일의 무결성 확인에 실패했습니다.');out[name]=raw;
    }return out;
  }
  const column=i=>{let s='';for(i++;i;i=Math.floor((i-1)/26))s=String.fromCharCode(65+(i-1)%26)+s;return s;};
  const colIndex=s=>[...s].reduce((n,c)=>n*26+c.charCodeAt(0)-64,0)-1;
  function makeXlsx(sheets){
    const files={},names=new Set();const namespace='http://schemas.openxmlformats.org/spreadsheetml/2006/main';
    sheets.forEach((sheet,i)=>{if(!sheet.name||sheet.name.length>31||/[\\/?*\[\]:]/.test(sheet.name)||names.has(sheet.name))throw Error('엑셀 시트 이름을 확인하세요.');names.add(sheet.name);const rows=sheet.rows;
      files[`xl/worksheets/sheet${i+1}.xml`]=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="${namespace}"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/></sheetView></sheetViews><cols>${(sheet.widths||rows[0].map(()=>20)).map((w,j)=>`<col min="${j+1}" max="${j+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${rows.map((r,ri)=>`<row r="${ri+1}"${ri===0?' ht="26" customHeight="1"':''}>${r.map((x,ci)=>{if(x===null||x===undefined)return '';const ref=column(ci)+(ri+1),style=ri===0?1:typeof x==='number'&&!Number.isInteger(x)?2:0;return typeof x==='number'&&Number.isFinite(x)?`<c r="${ref}" s="${style}"><v>${x}</v></c>`:`<c r="${ref}" s="${style}" t="inlineStr"><is><t xml:space="preserve">${xml(x)}</t></is></c>`;}).join('')}</row>`).join('')}</sheetData><autoFilter ref="A1:${column(rows[0].length-1)}${rows.length}"/></worksheet>`;
    });
    files['[Content_Types].xml']=`<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}</Types>`;
    files['_rels/.rels']='<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>';
    files['xl/workbook.xml']=`<?xml version="1.0"?><workbook xmlns="${namespace}" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${xml(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets></workbook>`;
    files['xl/_rels/workbook.xml.rels']=`<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${sheets.length+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
    files['xl/styles.xml']=`<?xml version="1.0"?><styleSheet xmlns="${namespace}"><fonts count="2"><font><sz val="11"/><name val="맑은 고딕"/></font><font><b/><color rgb="FFFFFFFF"/><sz val="11"/><name val="맑은 고딕"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF153F3D"/><bgColor indexed="64"/></patternFill></fill></fills><borders count="1"><border><left/><right/><top/><bottom/><diagonal/></border></borders><cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs><cellXfs count="3"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/><xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1"/><xf numFmtId="4" fontId="0" fillId="0" borderId="0" xfId="0" applyNumberFormat="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
    return zip(files);
  }
  async function readXlsx(input){
    const files=await unzip(input),get=n=>files[n]?dec(files[n]):'';const book=get('xl/workbook.xml');if(!book)throw Error('엑셀 통합문서가 없습니다.');
    const first=book.match(/<sheet\b[^>]*\br:id="([^"]+)"/);const rels=get('xl/_rels/workbook.xml.rels');let sheetPath='xl/worksheets/sheet1.xml';
    if(first){for(const m of rels.matchAll(/<Relationship\b[^>]*\/?\s*>/g)){const id=m[0].match(/\bId="([^"]+)"/)?.[1],target=m[0].match(/\bTarget="([^"]+)"/)?.[1];if(id===first[1]&&target)sheetPath=target.startsWith('/')?target.slice(1):'xl/'+target;}}
    const shared=[...get('xl/sharedStrings.xml').matchAll(/<si\b[^>]*>([\s\S]*?)<\/si>/g)].map(m=>[...m[1].matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(t=>unxml(t[1])).join(''));
    const styles=get('xl/styles.xml'),custom=new Map([...styles.matchAll(/<numFmt\b[^>]*numFmtId="(\d+)"[^>]*formatCode="([^"]+)"/g)].map(m=>[Number(m[1]),unxml(m[2])]));
    const xfBlock=styles.match(/<cellXfs\b[^>]*>([\s\S]*?)<\/cellXfs>/)?.[1]||'';const dateStyles=[...xfBlock.matchAll(/<xf\b[^>]*>/g)].map(m=>{const id=Number(m[0].match(/numFmtId="(\d+)"/)?.[1]||0);return (id>=14&&id<=22)||(id>=45&&id<=47)||/[yd]/i.test((custom.get(id)||'').replace(/"[^"]*"/g,''));});
    const rows=[];for(const rm of get(sheetPath).matchAll(/<row\b[^>]*>([\s\S]*?)<\/row>/g)){const row=[];for(const cm of rm[1].matchAll(/<c\b([^>]*?)(?:\/>|>([\s\S]*?)<\/c>)/g)){const ref=cm[1].match(/\br="([A-Z]+)\d+"/)?.[1];if(!ref)continue;const ci=colIndex(ref);if(ci>500)throw Error('500열 이하의 표를 사용하세요.');const type=cm[1].match(/\bt="([^"]+)"/)?.[1];let val=cm[2]?.match(/<v\b[^>]*>([\s\S]*?)<\/v>/)?.[1]??'';if(type==='inlineStr')val=[...(cm[2]||'').matchAll(/<t\b[^>]*>([\s\S]*?)<\/t>/g)].map(m=>unxml(m[1])).join('');else if(type==='s')val=shared[Number(val)]??'';else if(type==='str'||type==='e')val=unxml(val);else if(val!==''){val=Number(val);const st=Number(cm[1].match(/\bs="(\d+)"/)?.[1]||0);if(dateStyles[st])val=normalizeDate(val+(/date1904="(?:1|true)"/.test(book)?1462:0));}row[ci]=val;}
      if(row.some(v=>v!==''&&v!==undefined))rows.push(Array.from({length:row.length},(_,i)=>row[i]??''));if(rows.length>100000)throw Error('100,000행 이하의 표를 사용하세요.');}
    if(!rows.length)throw Error('첫 번째 시트에 표 데이터가 없습니다.');return rows;
  }
  function makeDocx(title,body){
    const namespace='http://schemas.openxmlformats.org/wordprocessingml/2006/main';
    const p=(line,heading=false)=>`<w:p>${heading?'<w:pPr><w:pStyle w:val="Heading1"/></w:pPr>':''}<w:r><w:t xml:space="preserve">${xml(line)}</w:t></w:r></w:p>`;
    return zip({
      '[Content_Types].xml':'<?xml version="1.0"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.styles+xml"/></Types>',
      '_rels/.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
      'word/_rels/document.xml.rels':'<?xml version="1.0"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>',
      'word/styles.xml':`<?xml version="1.0"?><w:styles xmlns:w="${namespace}"><w:docDefaults><w:rPrDefault><w:rPr><w:rFonts w:ascii="Calibri" w:eastAsia="맑은 고딕"/><w:sz w:val="22"/></w:rPr></w:rPrDefault><w:pPrDefault><w:pPr><w:spacing w:after="120" w:line="300" w:lineRule="auto"/></w:pPr></w:pPrDefault></w:docDefaults><w:style w:type="paragraph" w:styleId="Heading1"><w:name w:val="heading 1"/><w:pPr><w:keepNext/><w:spacing w:before="260" w:after="140"/></w:pPr><w:rPr><w:b/><w:sz w:val="30"/><w:color w:val="153F3D"/></w:rPr></w:style></w:styles>`,
      'word/document.xml':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="${namespace}"><w:body>${p(title,true)}${text(body).split(/\r?\n/).map(line=>p(line,/^\d+[.)]\s/.test(line))).join('')}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134"/></w:sectPr></w:body></w:document>`
    });
  }
  const api={text,clone,h,pad,today,dateOK,shiftDay,normalizeDate,number,amount,nonnegative,short,idOK,uid,fmt,money,sum,unique,parseCSV,csvCell,toCSV,tableObjects,parseJSON,backup,restore,PRIVATE_PATTERN,validateExpense,normalizeIP,normalizeMAC,validateInventory,inventoryWarnings,CRITERIA,REQS,weights,eligible,supplierRanking,planProgress,validateSuppliers,MES_HEAD,SAP_HEAD,importReport,validateReport,reportModel,zip,unzip,makeXlsx,readXlsx,makeDocx};
  root.WorkTools=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
