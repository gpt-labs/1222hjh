#!/usr/bin/env node
import fs from 'node:fs';
import path from 'node:path';
import {createRequire} from 'node:module';
const require=createRequire(import.meta.url),C=require('./worktools-core.cjs');
const [dateArg,inputArg='input',outputArg='output']=process.argv.slice(2);
if(!dateArg){console.log('사용법: node report.mjs YYYYMMDD [입력폴더] [출력폴더]\nCSV/XLSX 첫 시트: mes_prod_YYYYMMDD, sap_sales_YYYYMMDD\n원본은 읽기만 하며 기존 결과 파일을 덮어쓰지 않습니다.');process.exit(0);}
try{
 const date=C.normalizeDate(dateArg),previous=C.shiftDay(date,-1),input=path.resolve(inputArg),output=path.resolve(outputArg),files=fs.readdirSync(input),records=[];
 const before=files.map(n=>{const p=path.join(input,n);return fs.statSync(p).isFile()?[n,fs.statSync(p).mtimeMs,fs.readFileSync(p).toString('base64')]:null;}).filter(Boolean);
 for(const day of [previous,date])for(const kind of ['mes','sap']){
   const prefix=(kind==='mes'?'mes_prod_':'sap_sales_')+day.replaceAll('-',''),matches=files.filter(n=>n.replace(/\.(csv|xlsx)$/i,'')===prefix);
   if(!matches.length&&day===previous)continue;if(matches.length!==1)throw Error(prefix+' 자료가 없거나 여러 개입니다.');
   const file=path.join(input,matches[0]),data=fs.readFileSync(file);let rows;
   if(/\.xlsx$/i.test(file))rows=await C.readXlsx(data);else{let decoded;try{decoded=new TextDecoder('utf-8',{fatal:true}).decode(data);}catch{decoded=new TextDecoder('euc-kr',{fatal:true}).decode(data);}rows=C.parseCSV(decoded);}
   const imported=C.importReport(rows,kind);if(imported.some(r=>r.date!==day))throw Error(matches[0]+': 파일명과 자료 날짜가 다릅니다.');records.push(...imported);
 }
 const state={date,records,includeDuplicates:false},errors=C.validateReport(state);if(errors.length)throw Error(errors.join('\n'));
 const m=C.reportModel(state);if(!m.ready)throw Error(m.warnings.join('\n'));
 const stamp=date.replaceAll('-',''),xlsx=path.join(output,'일일실적보고서_'+stamp+'.xlsx'),md=path.join(output,'요약_'+stamp+'.md');
 if(fs.existsSync(xlsx)||fs.existsSync(md))throw Error('같은 날짜의 결과가 이미 있습니다. 다른 출력 폴더를 선택하세요.');
 const workbook=C.makeXlsx([{name:'일일실적',rows:[['품목코드','라인','계획','생산','불량','출고','매출(천원)'],...m.rows,['전체 합계','',...m.totals]]},{name:'합계_대조표',rows:[['항목','원본 합계','보고서 합계','차이'],...m.checks.map(r=>[r.label,r.source,r.report,r.diff])]}]);
 for(const [n,time,b64]of before){const p=path.join(input,n);if(fs.statSync(p).mtimeMs!==time||fs.readFileSync(p).toString('base64')!==b64)throw Error('입력 파일 변경을 감지했습니다. 다시 실행하세요.');}
 const changes=m.changes.map(x=>`${x.code} ${x.label} ${x.rate===null?'비교 불가':(x.rate>0?'+':'')+x.rate.toFixed(1)+'%'}`).join(', ')||'±10% 이상 변동 없음';
 const summary=`${date} · 합계 대조 5개 항목 일치\n전일 대비 · ${changes}\n검토 · ${m.warnings.join(' / ')||'누락·중복 경고 없음'}\n`;
 fs.mkdirSync(output,{recursive:true});fs.writeFileSync(xlsx,workbook,{flag:'wx'});fs.writeFileSync(md,summary,{flag:'wx'});console.log(summary+'저장: '+xlsx);
}catch(err){console.error('생성 중단: '+err.message);process.exitCode=1;}
