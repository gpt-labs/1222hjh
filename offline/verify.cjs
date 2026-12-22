const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const C=require('./src/core.js'),D=require('./src/data.js'),P=require('./src/presentation.js');
const id='hjh',factory='reports',validator='validateReport';
const validate=C[validator]||D[validator],data=D[factory](true);
assert.deepEqual(validate(data),[]);
assert.deepEqual(C.restore(id,JSON.stringify(C.backup(id,data)),validate),data);
assert.throws(()=>C.restore('another',JSON.stringify(C.backup(id,data)),validate));
assert.throws(()=>P.report(id,{title:'오류',steps:'1. 입력'}));
const draft={title:'가상 오류',steps:'1. 입력\n2. 저장',actual:'표시되지 않음',expected:'표시됨'};
const text=P.report(id,draft,{browser:'PRIVATE_TEST_ENV'});assert(!text.includes('PRIVATE_TEST_ENV'));
assert(P.report(id,{...draft,includeEnvironment:true},{browser:'QA_BROWSER',width:390,height:844}).includes('QA_BROWSER'));
assert(!new URL(P.issueURL(id)).searchParams.has('body'));
assert.equal(P.guideSteps(id).length,3);
for(const name of ['index.html','사용안내.html']){const html=fs.readFileSync(path.join(__dirname,name),'utf8');assert(!/<script[^>]+src=/.test(html));assert(!/<link[^>]+href=["']https?:/.test(html));for(const s of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi))new vm.Script(s[1]);}
if(id==='pjc'){assert.throws(()=>C.normalizeIP('999.999.999.999'));assert.throws(()=>C.normalizeMAC('zz'));}
if(id==='cds')for(const value of ['-5000','1e3','5000.99'])assert.throws(()=>C.amount(value));
if(id==='hjh'){const m=C.reportModel(data);assert.equal(m.totals[1],1760);}
console.log('PASS: app validation, backup roundtrip, report privacy, guide, offline HTML syntax'+(id==='hjh'?', production1760':''));
