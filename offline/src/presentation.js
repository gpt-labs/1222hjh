(function(root){
 'use strict';
 const VERSION='2026.12.22',THEME_KEY='worktools:theme:v1';
 const apps={
  pjc:{name:'전산 자산 관리',repo:'bluefox1217-afk/it-inventory',first:'가상 자산으로 대장과 점검 목록을 살펴보세요.',work:'자산을 추가한 뒤 SW·IP 연결을 확인하세요. 잘못된 주소는 저장 전에 알려드립니다.',output:'점검 목록을 검토하고 엑셀 보고서와 JSON 백업을 보관하세요.'},
  cds:{name:'외근 지출 정산',repo:'dsje0219-dev/field-expense-check',first:'가상 예시로 프리셋과 오늘의 합계를 확인하세요.',work:'금액과 사용 날짜를 입력하세요. 지난 기록은 지출 내역에서 수정할 수 있습니다.',output:'월별 정산에서 합계를 확인하고 CSV·보고서와 JSON 백업을 보관하세요.'},
  hjh:{name:'일일 실적 보고',repo:'hanhaha1-byte/daily-output-dashboard',first:'가상 예시에서 생산 1,760개와 합계 대조 결과를 확인하세요.',work:'CSV·XLSX 자료를 불러와 미리보기를 검토한 뒤 적용하세요. 기준일에 맞춰 합계가 바뀝니다.',output:'합계와 변동 검토에서 원자료를 대조한 뒤 엑셀 보고서와 JSON 백업을 저장하세요.'},
  chg:{name:'업무 문서 작성',repo:'HankyulCha/HWP-Remote',first:'문서 종류를 고른 뒤 가상 예시 넣기로 초안을 만들어 보세요.',work:'필수 정보를 채우고 결과의 원문·수치를 대조하세요. 내용을 수정하면 담당자 확인이 해제됩니다.',output:'담당자 확인 후 TXT·DOCX·HTML을 저장하세요. 자동 저장은 기본 꺼짐이므로 닫기 전에 백업을 보관하세요.'},
  sbh:{name:'공급업체 평가',repo:'sbhee8889-art/china-supplier-development-tool',first:'가상 예시로 전체 점수와 선정 자격을 갖춘 후보의 차이를 확인하세요.',work:'평가 기준을 조정하고 업체별 근거·확인일·검토자를 기록하세요. 필수 조건과 검증 상태를 함께 검토합니다.',output:'추진플랜을 갱신하고 보고서와 기록에서 비교 결과·JSON 백업을 저장하세요.'},
  lsm:{name:'GitHub 실습',repo:'n38317a-ai/github-education',first:'첫 단계 시작을 눌러 내 포크와 원본의 차이부터 익혀 보세요.',work:'각 단계의 체크리스트와 확인 문제를 완료하고, 프로젝트 실습에서 한 가지 변경을 직접 검증하세요.',output:'학습 기록에 실제 검증 결과를 적고 학습일지와 JSON 백업을 저장하세요. GitHub 변경은 자동 실행되지 않습니다.'}
 };
 function get(key){try{return root.localStorage.getItem(key);}catch{return null;}}
 function put(key,value){try{root.localStorage.setItem(key,value);return true;}catch{return false;}}
 function chosenTheme(){const v=get(THEME_KEY);return v==='light'||v==='dark'?v:root.matchMedia?.('(prefers-color-scheme: dark)').matches?'dark':'light';}
 function applyTheme(value){const theme=value==='dark'?'dark':'light';if(root.document){document.documentElement.dataset.theme=theme;document.querySelectorAll('[data-theme-choice]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.themeChoice===theme)));}return theme;}
 function setTheme(value){applyTheme(value);return put(THEME_KEY,value==='dark'?'dark':'light');}
 function themeControls(){return '<div class="theme-switch" role="group" aria-label="화면 테마"><button type="button" data-theme-choice="light" aria-pressed="false">라이트</button><button type="button" data-theme-choice="dark" aria-pressed="false">다크</button></div>';}
 function guideSeen(id){return get('worktools:guide:'+id+':v1')==='done';}
 function finishGuide(id){return put('worktools:guide:'+id+':v1','done');}
 function guideSteps(id){const a=apps[id]||apps.pjc;return [{title:'예시로 먼저 살펴보기',text:a.first},{title:'입력하고 검토하기',text:a.work},{title:'결과와 백업 보관하기',text:a.output}];}
 function report(id,fields,environment={}){
  const a=apps[id];if(!a)throw Error('알 수 없는 도구입니다.');
  const clean=(key,max)=>String(fields[key]||'').trim().slice(0,max);
  const title=clean('title',120),steps=clean('steps',2000),expected=clean('expected',1000),actual=clean('actual',1000);
  if(!title||!steps||!actual)throw Error('제목, 재현 순서, 실제 결과를 입력하세요.');
  const lines=['# '+title,'','도구: '+a.name,'버전: '+VERSION,'','## 재현 순서',steps,'','## 기대 결과',expected||'작성하지 않음','','## 실제 결과',actual];
  if(fields.includeEnvironment){lines.push('','## 실행 환경','테마: '+(environment.theme==='dark'?'다크':'라이트'),'화면: '+String(environment.width||'?')+' × '+String(environment.height||'?'),'브라우저: '+String(environment.browser||'정보 없음').slice(0,300));}
  lines.push('','업무 데이터·파일·저장 내용·현재 파일 경로는 자동 첨부하지 않았습니다.');
  return lines.join('\n');
 }
 function issueURL(id){const a=apps[id];return a?'https://github.com/'+a.repo+'/issues/new?title='+encodeURIComponent('['+a.name+'] 오류 제보'):null;}
 const api={VERSION,apps,chosenTheme,applyTheme,setTheme,themeControls,guideSeen,finishGuide,guideSteps,report,issueURL};
 root.WorkPresentation=api;if(typeof module!=='undefined'&&module.exports)module.exports=api;
 if(root.document){applyTheme(chosenTheme());document.addEventListener('click',e=>{const b=e.target.closest('[data-theme-choice]');if(!b)return;const saved=setTheme(b.dataset.themeChoice);const note=document.querySelector('#preference-note');if(note){note.textContent=saved?'':'테마를 기기에 기억하지 못했습니다. 현재 화면에는 적용했습니다.';note.hidden=saved;}});}
})(globalThis);
