(()=>{
 'use strict';const U=WorkUI,P=WorkPresentation,C=WorkTools,originalMount=U.mount;
 let draft={title:'',steps:'',expected:'',actual:'',includeEnvironment:false};
 U.mount=function(config){originalMount(config);setup(config);};
 function setup(config){
  if(globalThis.WorkProduct?.standalone){U.$('.brand').href='./사용안내.html';const back=U.$('.rail-bottom a');back.href='./사용안내.html';back.textContent='사용 안내 열기';}
  const workspace=U.$('.workspace');
  workspace.insertAdjacentHTML('afterbegin',`<div class="app-utilities" aria-label="도움과 화면 설정"><button type="button" class="utility-button" id="start-guide-btn">${U.icon('book')}시작 가이드</button>${P.themeControls()}<button type="button" class="utility-button" id="bug-report-btn">${U.icon('warning')}버그 신고</button></div><p id="preference-note" class="note" role="status" hidden></p>`);
  U.$('#content').insertAdjacentHTML('beforebegin','<section id="start-guide" class="start-guide" aria-labelledby="guide-title" hidden></section>');
  P.applyTheme(P.chosenTheme());U.$('#start-guide-btn').onclick=()=>showGuide(config,true);U.$('#bug-report-btn').onclick=()=>showBugReport(config);
  if(!P.guideSeen(config.id))showGuide(config,false);
 }
 function showGuide(config,focus){
  let step=0;const box=U.$('#start-guide'),steps=P.guideSteps(config.id);box.hidden=false;
  function dismiss(){const saved=P.finishGuide(config.id);box.hidden=true;U.$('#start-guide-btn').focus();if(!saved)U.toast('가이드를 닫았습니다. 기기에 기억하지 못해 다음 실행에 다시 보일 수 있습니다.');}
  function draw(){const s=steps[step];box.innerHTML=`<div class="guide-heading"><h2 id="guide-title" tabindex="-1">${C.h(config.title)} 시작 가이드</h2><button type="button" class="text-button" data-guide-skip>건너뛰기</button></div><div class="guide-progress" aria-label="${step+1} / ${steps.length}단계">${steps.map((x,i)=>`<span class="${i===step?'current':''}" aria-current="${i===step?'step':'false'}">${i+1}. ${C.h(x.title)}</span>`).join('')}</div><div class="guide-copy" aria-live="polite" aria-atomic="true"><h3>${C.h(s.title)}</h3><p>${C.h(s.text)}</p></div><div class="guide-actions"><span class="note">실제 작업은 아래 화면에서 진행합니다.</span><div class="actions">${U.btn('이전','data-guide-prev'+(step===0?' disabled':''),'small')}${U.btn(step===steps.length-1?'가이드 마치기':'다음','data-guide-next','small primary')}</div></div>`;
   U.$('[data-guide-skip]',box).onclick=dismiss;U.$('[data-guide-prev]',box).onclick=()=>{if(step>0){step--;draw();U.$('[data-guide-next]',box).focus();}};U.$('[data-guide-next]',box).onclick=()=>{if(step===steps.length-1)dismiss();else{step++;draw();U.$('[data-guide-next]',box).focus();}};
  }
  draw();if(focus){box.scrollIntoView({block:'start',behavior:'auto'});U.$('#guide-title').focus();}
 }
 function showBugReport(config){
  const body=`<p class="note">재현 방법을 적고 내용을 확인한 뒤 복사하거나 파일로 저장하세요. 업무 데이터·첨부 파일·저장 내용은 자동 수집하지 않습니다.</p><form id="bug-report-form" novalidate class="stack bug-report-form">${U.errorBox()}${U.field('제목','title',draft.title,{required:true,maxLength:120,placeholder:'예: 지출 수정 후 합계가 갱신되지 않음'})}${U.field('재현 순서','steps',draft.steps,{type:'textarea',required:true,maxLength:2000,placeholder:'1. 어느 화면에서\n2. 어떤 값을 입력하고\n3. 어떤 버튼을 눌렀는지'})}${U.field('기대 결과','expected',draft.expected,{type:'textarea',maxLength:1000})}${U.field('실제 결과','actual',draft.actual,{type:'textarea',required:true,maxLength:1000})}<label class="check-line"><input type="checkbox" name="includeEnvironment"${draft.includeEnvironment?' checked':''}>브라우저·화면 크기·테마 정보 포함</label><p class="note">개인정보나 회사의 실제 자료는 적지 마세요. 입력한 신고 초안은 새로고침하면 사라집니다.</p><section id="bug-preview" class="stack" hidden><h3>제출 전 미리보기</h3><textarea id="bug-report-preview" class="control" rows="12" readonly aria-label="버그 신고 미리보기"></textarea><p class="note">GitHub에서는 이 내용을 붙여넣고 제출을 눌러야 이슈가 등록됩니다. 아래 버튼은 이슈 작성 페이지만 엽니다.</p></section></form>`;
  const footer=`<button type="submit" form="bug-report-form" class="button primary" id="bug-preview-btn">내용 만들기</button>${U.btn('내용 복사','id="bug-copy" disabled')}${U.btn('파일 저장','id="bug-download" disabled')}${U.btn('GitHub 이슈 열기','id="bug-github" disabled')}`;
  const d=U.dialog('버그 신고 · '+config.title,body,footer);d.setAttribute('aria-label','버그 신고 · '+config.title);
  const form=U.$('#bug-report-form',d);let output='';
  const controls=['#bug-copy','#bug-download','#bug-github'].map(s=>U.$(s,d));
  function capture(){const fd=new FormData(form);draft={title:fd.get('title')||'',steps:fd.get('steps')||'',expected:fd.get('expected')||'',actual:fd.get('actual')||'',includeEnvironment:fd.has('includeEnvironment')};}
  form.oninput=()=>{capture();output='';controls.forEach(b=>b.disabled=true);U.$('#bug-preview',d).hidden=true;U.$('#bug-preview-btn',d).textContent='내용 만들기';};
  form.onsubmit=e=>{e.preventDefault();capture();try{output=P.report(config.id,draft,{theme:document.documentElement.dataset.theme,width:innerWidth,height:innerHeight,browser:navigator.userAgent});const errors=U.$('.form-error',form);errors.hidden=true;U.$('#bug-report-preview',d).value=output;U.$('#bug-preview',d).hidden=false;controls.forEach(b=>b.disabled=false);U.$('#bug-preview-btn',d).textContent='미리보기 갱신';U.$('#bug-report-preview',d).focus();}catch(err){U.formError(form,err.message);}};
  U.$('#bug-copy',d).onclick=()=>{if(output)U.copy(output);};U.$('#bug-download',d).onclick=()=>{if(output)U.download('버그신고_1222'+config.id+'_'+C.today().replaceAll('-','')+'.md',output,'text/markdown;charset=utf-8');};
  U.$('#bug-github',d).onclick=()=>{if(output)window.open(P.issueURL(config.id),'_blank','noopener,noreferrer');};
 }
})();
