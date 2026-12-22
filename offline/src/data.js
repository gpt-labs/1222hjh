(function(root){
  'use strict'; const C=root.WorkTools;
  function inventory(demo=false){
    const data={sample:demo,hardware:[],software:[],network:[],history:[]};if(!demo)return data;const day=C.today();
    data.hardware=[
      {id:'PC-001',kind:'데스크탑',model:'설계용 워크스테이션',serial:'DEMO-PC-01',department:'설계1팀',owner:'E-101',location:'본관 3층',acquired:C.shiftDay(day,-700),warranty:C.shiftDay(day,120),status:'사용중',note:'가상 예시 · 설계 검토용'},
      {id:'PC-002',kind:'데스크탑',model:'업무용 데스크탑',serial:'DEMO-PC-02',department:'관리팀',owner:'E-102',location:'본관 2층',acquired:C.shiftDay(day,-900),warranty:C.shiftDay(day,21),status:'사용중',note:'보증 갱신 확인'},
      {id:'PC-003',kind:'데스크탑',model:'생산기술 데스크탑',serial:'DEMO-PC-03',department:'생산기술',owner:'',location:'공장동',acquired:C.shiftDay(day,-1200),warranty:C.shiftDay(day,-80),status:'수리',note:'전원 점검 대기'},
      {id:'NB-001',kind:'노트북',model:'비즈니스 노트북 14',serial:'DEMO-NB-01',department:'영업팀',owner:'E-201',location:'본관 2층',acquired:C.shiftDay(day,-600),warranty:C.shiftDay(day,19),status:'사용중',note:'외근용'},
      {id:'NB-002',kind:'노트북',model:'비즈니스 노트북 15',serial:'DEMO-NB-02',department:'전산재고',owner:'',location:'전산실',acquired:C.shiftDay(day,-300),warranty:C.shiftDay(day,800),status:'재고',note:'입사자 지급 대기'},
      {id:'MON-001',kind:'모니터',model:'27인치 QHD',serial:'DEMO-MON-01',department:'설계1팀',owner:'E-101',location:'본관 3층',acquired:C.shiftDay(day,-500),warranty:C.shiftDay(day,150),status:'사용중',note:'듀얼 모니터'},
      {id:'PC-004',kind:'데스크탑',model:'설계용 워크스테이션',serial:'DEMO-PC-04',department:'설계2팀',owner:'E-103',location:'본관 3층',acquired:C.shiftDay(day,-600),warranty:C.shiftDay(day,400),status:'사용중',note:''}
    ];
    data.software=[
      {id:'SW-01',name:'Office 구독',version:'365',type:'구독',owned:120,used:112,renewal:C.shiftDay(day,100),assets:['PC-001','PC-002','PC-004','NB-001'],note:'가상 예시'},
      {id:'SW-02',name:'한글',version:'2024',type:'영구',owned:80,used:80,renewal:'',assets:['PC-002','NB-001'],note:'여유 수량 없음'},
      {id:'SW-03',name:'CAD 설계',version:'2025',type:'구독',owned:12,used:13,renewal:C.shiftDay(day,150),assets:['PC-001','PC-004'],note:'사용 수량 점검'},
      {id:'SW-04',name:'협업 라이선스',version:'2025',type:'동시접속',owned:25,used:19,renewal:C.shiftDay(day,120),assets:['PC-004'],note:''},
      {id:'SW-05',name:'공정 설계',version:'SX',type:'구독',owned:8,used:8,renewal:C.shiftDay(day,17),assets:['PC-001'],note:'갱신 견적 확인'}
    ];
    data.network=[
      {id:'NET-001',ip:'192.168.10.21',vlan:'설계망',mac:'02:AA:BB:00:10:21',asset:'PC-001',allocation:'고정',location:'설계1팀',status:'사용중',note:''},
      {id:'NET-002',ip:'192.168.10.22',vlan:'설계망',mac:'02:AA:BB:00:10:22',asset:'PC-004',allocation:'고정',location:'설계2팀',status:'사용중',note:''},
      {id:'NET-003',ip:'192.168.10.21',vlan:'설계망',mac:'02:AA:BB:00:10:99',asset:'NB-001',allocation:'고정',location:'영업팀',status:'사용중',note:'중복 IP 경고 예시'},
      {id:'NET-004',ip:'192.168.20.15',vlan:'관리망',mac:'02:AA:BB:00:20:15',asset:'PC-002',allocation:'고정',location:'관리팀',status:'사용중',note:''}
    ];return data;
  }
  function expenses(demo=false){const d={sample:demo,items:[],budget:0};if(demo){const t=C.today();d.budget=300000;d.items=[['coffee','아메리카노',4500,0],['meal','점심',10000,0],['parking','방문 주차',3000,0],['transit','택시',12000,0],['meal','지난 외근 식사',12000,-1]].map(([cat,memo,amount,offset],i)=>({id:'demo-exp-'+i,cat,memo,amount,date:C.shiftDay(t,offset),ts:Date.now()-i*60000}));}return d;}
  function reports(demo=false){const t=C.today(),d={sample:demo,date:t,records:[],includeDuplicates:false,title:'일일 실적 보고서'};if(!demo)return d;
    for(const offset of [-1,0]){const date=C.shiftDay(t,offset);for(const [line,code,plan,prod,defect]of [['A라인','P-101',1000,offset?800:980,12],['B라인','P-101',200,200,2],['B라인','P-202',600,580,5]])d.records.push({id:C.uid('mes'),kind:'mes',date,line,code,plan,prod,defect});for(const [code,ship,sales]of [['P-101',950,47500],['P-202',offset?500:450,offset?20000:18000]])d.records.push({id:C.uid('sap'),kind:'sap',date,code,ship,sales});}return d;
  }
  function project(demo=false){const p={id:C.uid('project'),sample:demo,name:demo?'자동화라인 협력사 검토 · 가상 예시':'새 업체 개발 프로젝트',date:C.today(),payment:'계약금 30% / 검수·입고 50% / 설치 승인 20%',request:'',weights:{cost:25,schedule:20,as:25,existence:20,tech:10},suppliers:[],steps:[]};
    if(demo){p.suppliers=[
      {id:'supplier-a',name:'A사 (예시)',costRate:18,leadWeeks:14,asNote:'동남아·유럽 거점',verify:'검증완료',checkedDate:C.today(),reviewer:'구매팀',req:{entity:'예',autoExp:'예',engineers:'예',payment:'예'},scores:{cost:5,schedule:4,as:3,existence:5,tech:4},evidence:{cost:'비교 견적서 A · 가상',schedule:'납기 제안서 A · 가상',as:'서비스 거점 목록 · 가상',existence:'실사 확인 메모 · 가상',tech:'기술 제안서 · 가상'},pros:'원가 경쟁력\n존속·실적 검증 완료',cons:'일부 지역 A/S 방식 추가 확인',risk:'북미 대응 체계 확인 필요',paymentNote:'표준 결제조건 수용'},
      {id:'supplier-b',name:'B사 (예시)',costRate:12,leadWeeks:15,asNote:'유럽·북미·아시아',verify:'확인필요',checkedDate:'',reviewer:'',req:{entity:'예',autoExp:'예',engineers:'예',payment:'아니오'},scores:{cost:3,schedule:3,as:5,existence:4,tech:5},evidence:{cost:'가상 견적서 B',schedule:'가상 일정안 B',as:'거점 자료 확인 대기',existence:'확인 대기',tech:'가상 제안서 B'},pros:'A/S 네트워크\n기술 제안 우수',cons:'결제조건 협상 필요',risk:'실제 운영 거점 증빙 확인',paymentNote:'계약금 조건 협상 중'},
      {id:'supplier-c',name:'C사 (예시)',costRate:27,leadWeeks:11,asNote:'해외 거점 미확인',verify:'보류/주의',checkedDate:'',reviewer:'',req:{entity:'예',autoExp:'예',engineers:'미확인',payment:'미확인'},scores:{cost:5,schedule:5,as:2,existence:1,tech:3},evidence:{cost:'가상 견적서 C',schedule:'증빙 확인 필요',as:'미확인',existence:'미확인',tech:'가상 설명 자료'},pros:'제시 원가와 납기 우수',cons:'실제 납품 실적 미확인',risk:'사업자·최근 납품 실적 원본 확인 전 보류',paymentNote:'확인 필요'}
    ];p.steps=['목표 원가·사양·A/S 조건 정의','후보 업체 발굴 및 1차 검토','존속·실적 및 견적 검증','현지 실사와 서비스 체계 확인','최종 비교·선정·계약','파일럿 제작 및 검수'].map((title,i)=>({id:'step-'+i,title,period:`W${i*2+1}~W${i*2+2}`,due:'',status:'예정',owner:['구매·기술','구매','구매·품질','기술·품질','구매·경영','생산기술'][i],output:''}));}
    return p;
  }
  function suppliers(demo=false){const p=project(demo);return {sample:demo,active:p.id,projects:[p]};}
  const DOCS=[
    {id:'inspection',name:'부적합 검토 보고서',description:'검사 사실과 근거, 결재 전 확인사항을 구분합니다.',fields:[['검사 건 ID',true,'CASE-2026-001 (가상)'],['제품 구분',true,'해외직구 건강기능식품류 · 가상 제품 A (캡슐형)'],['검사 단계',true,'구매검사 → 정밀검사'],['검출 내용',true,'성분 X 검출 (가상 수치: 1회 섭취량 기준 0.00 mg)'],['참고 자료',true,'정밀검사 결과서 요약표(가상)'],['확인 필요 사항',false,'최종 처리 여부 담당자 검토 대기']]},
    {id:'notice',name:'공개·차단 안내 문안',description:'공개 전에 제품·사유·조치·안내·문의 정보를 검토합니다.',fields:[['제품명',true,'가상 제품 A (제조국: 가상국)'],['주요 사유',true,'정밀검사에서 성분 X 검출'],['조치 예정',true,'담당자 최종 확정 후 공개 및 반입 차단 요청'],['소비자 안내 요지',true,'구매·섭취 주의와 이상 사례 신고 안내'],['연락처/URL',true,'담당 부서 안내 창구 (가상 예시)']]},
    {id:'survey',name:'실태조사 요약',description:'원자료의 통계와 검토 제안을 구분해 정리합니다.',fields:[['조사 기간',true,'2026년 1~12월 (가상 집계)'],['통관정보 요약',true,'A군 42%, B군 28%, C군 18%, 기타 12% (가상)'],['온라인 설문 요약',true,'응답자 100명 (가상), 주요 구매 경로: 플랫폼 A 55%, B 30%'],['소비자 피해사례 요약',true,'총 20건 (가상), 주요 유형: 복용 후 불편 60%, 표기 불일치 25%'],['목적',true,'차년도 구매검사 우선 검토 대상 선정']]}
  ];
  function documents(){return {sample:false,active:'inspection',autosave:false,drafts:Object.fromEntries(DOCS.map(t=>[t.id,{fields:Object.fromEntries(t.fields.map(([k])=>[k,''])),extra:'',output:'',confirmed:false,format:'document',updated:''}]))};}
  function validateDocuments(d){if(!d||!DOCS.some(t=>t.id===d.active)||typeof d.autosave!=='boolean'||!d.drafts)return ['문서 작업 파일 형식을 확인하세요.'];const e=[];for(const t of DOCS){const x=d.drafts[t.id];if(!x||!x.fields||!t.fields.every(([k])=>typeof x.fields[k]==='string'&&x.fields[k].length<=10000)||typeof x.output!=='string'||x.output.length>100000||typeof x.extra!=='string'||x.extra.length>20000||typeof x.confirmed!=='boolean'||!['document','prompt'].includes(x.format))e.push(t.name+' 형식 오류');}return e;}
  function docMissing(template,draft){return template.fields.filter(([k,required])=>required&&(!draft.fields[k].trim()||/\[(?:확인 필요|미정)/.test(draft.fields[k]))).map(([k])=>k);}
  function parseDoc(template,raw){const fields=Object.fromEntries(template.fields.map(([k])=>[k,''])),extra=[];let active='';for(const line of raw.split(/\r?\n/)){const key=template.fields.find(([k])=>line.trimStart().startsWith('['+k+']'))?.[0];if(key)active=key;else if(line.trimStart().startsWith('['))active='';if(active){const val=key?line.trimStart().slice(key.length+2).trim():line;fields[active]+=(fields[active]?'\n':'')+val;}else extra.push(line);}return {fields,extra:extra.join('\n').trim()};}
  function buildDoc(template,draft){const values=template.fields.map(([k])=>draft.fields[k].trim()||'[확인 필요: '+k+']'),v=Object.fromEntries(template.fields.map(([k],i)=>[k,values[i]]));let output;
    if(draft.format==='prompt')output=`아래 자료만 사용해 ${template.name} 초안을 작성하세요. 원문 수치·예정/확정 여부를 보존하세요. 누락 사실은 확인 필요로 남기고 최종 판정을 내리지 마세요.\n\n`+template.fields.map(([k],i)=>`[${k}] ${values[i]}`).join('\n');
    else if(template.id==='inspection')output=`부적합 검토 보고서 (검토용 초안)\n\n1. 검사 개요\n관리 번호: ${v['검사 건 ID']}\n검사 대상: ${v['제품 구분']}\n검사 절차: ${v['검사 단계']}\n\n2. 검사 결과\n${v['검출 내용']}\n\n3. 근거 자료\n${v['참고 자료']}\n\n4. 결재 전 확인사항\n${v['확인 필요 사항']}\n\n※ 최종 판정은 담당자가 확인·확정합니다.`;
    else if(template.id==='notice')output=`대국민 공개 및 반입 차단 안내 (검토용 초안)\n\n제품명: ${v['제품명']}\n\n안내 사유\n${v['주요 사유']}\n\n조치 계획\n${v['조치 예정']}\n\n소비자 유의사항\n${v['소비자 안내 요지']}\n\n문의 및 신고\n${v['연락처/URL']}`;
    else output=`실태조사 요약 및 차년도 검토 (검토용 초안)\n\n조사 목적\n${v['목적']}\n\n조사 기간\n${v['조사 기간']}\n\n핵심 통계\n통관정보: ${v['통관정보 요약']}\n온라인 설문: ${v['온라인 설문 요약']}\n소비자 피해사례: ${v['소비자 피해사례 요약']}\n\n검토 제안\n품목군·구매 경로·피해 유형을 교차 검토하고, 원자료의 연결 여부를 확인한 후 우선순위를 정합니다.\n[확인 필요: 품목별 구매 경로와 피해사례 연결 자료]`;
    return output+(draft.extra.trim()?'\n\n미분류 원문 · 확인 필요\n'+draft.extra.trim():'');
  }
  function academy(){return {sample:false,done:[],answers:{},notes:'',handle:'gpt-labs'};}
  function validateAcademy(d){return d&&Array.isArray(d.done)&&d.done.every(x=>typeof x==='string'&&x.length<80)&&d.answers&&typeof d.answers==='object'&&typeof d.notes==='string'&&d.notes.length<=20000&&/^[A-Za-z0-9-]{1,39}$/.test(d.handle)?[]:['학습 기록 형식을 확인하세요.'];}
  const api={inventory,expenses,reports,project,suppliers,DOCS,documents,validateDocuments,docMissing,parseDoc,buildDoc,academy,validateAcademy};root.WorkData=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
})(typeof globalThis!=='undefined'?globalThis:this);
