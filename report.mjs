import {Workbook,SpreadsheetFile,FileBlob} from '@oai/artifact-tool'
import fs from 'node:fs'
import {createHash} from 'node:crypto'
import {fileURLToPath} from 'node:url'
process.chdir(fileURLToPath(new URL('.',import.meta.url)))
const check=(ok,msg)=>{if(!ok)throw Error(msg)}
const save=(p,data)=>fs.writeFileSync(p,data,{flag:'wx'})
const template='input/report_template.xlsx', name='일일실적'
const headers=['품목코드','라인','계획','생산','불량','출고','매출(천원)']
const paint=(s,a,color)=>{s.getRange(a).format={fill:color,font:{bold:true,color:'#FFFFFF'},rowHeight:26,verticalAlignment:'center'}}
const setup=(s,last,title,labels)=>{
 s.showGridLines=false
 s.getRange('A1:'+last+'1').merge()
 s.getRange('A1').values=[[title]]
 s.getRange('A4:'+last+'4').values=[labels]
 s.getRange('A1:'+last+'4').format.columnWidth=19
 paint(s,'A1:'+last+'1','#163552')
 paint(s,'A4:'+last+'4','#116D71')
 s.freezePanes.freezeRows(4)
}
if(process.argv[2]==='--sample'){
 fs.mkdirSync('input',{recursive:true})
 const w=Workbook.create(),s=w.worksheets.add(name)
 setup(s,'G','일일 실적 보고서  |  가상 데이터',headers)
 s.getRange('A2:G2').merge()
 check(!fs.existsSync(template),'양식 존재')
 save(template,(await SpreadsheetFile.exportXlsx(w)).data)
 for(const day of [20,21]){
 const d='2026-12-'+day,k=d.replaceAll('-',''),today=day===21
 save('input/mes_prod_'+k+'.csv', '\uFEFF일자,라인,품목코드,계획,실적,불량\n'+
 [d+',A라인,P-101,1000,'+(today?980:800)+',12',d+',B라인,P-101,200,200,2',d+',B라인,P-202,600,580,5'].join('\n'))
 save('input/sap_sales_'+k+'.csv','\uFEFF일자,품목코드,출고,매출(천원)\n'+d+',P-101,950,47500\n'+d+',P-202,'+(today?'450,18000':'500,20000'))
 }
 process.exit(0)
}
const files=fs.readdirSync('input')
const stamp=()=>files.map(f=>'input/'+f).filter(f=>fs.statSync(f).isFile()).map(f=>[f,fs.statSync(f,{bigint:true}).mtimeNs.toString(),createHash('sha256').update(fs.readFileSync(f)).digest('hex')])
const before=stamp()
const date=process.argv[2]??files.map(f=>f.match(/^(?:sap_sales|mes_prod)_(\d{8})\.(csv|xlsx)$/i)?.[1]).filter(Boolean).sort().at(-1)
const iso=d=>d.slice(0,4)+'-'+d.slice(4,6)+'-'+d.slice(6)
check(/^\d{8}$/.test(date)&&new Date(iso(date)).toISOString().startsWith(iso(date)),'기준일 오류')
const prev=new Date(Date.parse(iso(date))-86400000).toISOString().slice(0,10).replaceAll('-','')
fs.mkdirSync('output',{recursive:true})
const out='output/일일실적보고서_'+date+'.xlsx',md='output/요약_'+date+'.md'
check(!fs.existsSync(out)&&!fs.existsSync(md),'기존 결과 보존을 위해 중단합니다. 기존 결과를 별도 보관하세요.')
const load=async p=>SpreadsheetFile.importXlsx(await FileBlob.load(p))
const warnings=[],zero=()=>[0,0,0,0,0],raw=zero()
function csv(p){
 const b=fs.readFileSync(p)
 let t
 try{t=new TextDecoder('utf8',{fatal:true}).decode(b)}catch{t=new TextDecoder('euc-kr',{fatal:true}).decode(b)}
 return t.trimEnd().split(/\r?\n/).map(line=>line.split(/,(?=(?:[^"]*"[^"]*")*[^"]*$)/).map(v=>v.trim().replace(/^"(.*)"$/,'$1').replaceAll('""','"')))
}
async function read(d){
 const groups=new Map(),items=new Map()
 for(const mes of [true,false]){
 const prefix=(mes?'mes_prod_':'sap_sales_')+d
 const paths=files.filter(f=>f.startsWith(prefix+'.')&&/\.(csv|xlsx)$/i.test(f))
 if(!paths.length&&d===prev){warnings.push(prefix+' 없음');continue}
 check(paths.length===1,prefix+' 파일 누락 또는 복수')
 const p='input/'+paths[0]
 const [h,...rows]=/csv$/i.test(p)?csv(p):(await load(p)).worksheets.getItemAt(0).getUsedRange().values
 const cols=['일자','품목코드',...(mes?['라인','계획','실적','불량']:['출고','매출(천원)'])]
 const idx=cols.map(c=>{check(h.filter(x=>String(x).trim()===c).length===1,p+' 열 확인 '+c);return h.findIndex(x=>String(x).trim()===c)})
 const seen=new Set()
 check(rows.length,p+' 데이터 없음')
 for(const [i,r] of rows.entries()){
 const loc=prefix+' '+(i+2)+'행'
 let [day,code,...vals]=idx.map(j=>r[j])
 check([day,code,...vals].every(v=>v!=null&&String(v).trim()),loc+' 빈 값')
 if(typeof day==='number'&&day<100000)day=new Date((day-25569)*86400000).toISOString().slice(0,10)
 const parts=String(day).trim().split(/[-./]/)
 check(parts.map(v=>v.padStart(2,'0')).join('')===d,loc+' 일자 오류')
 code=String(code).trim().toUpperCase()
 const line=mes?String(vals.shift()).trim():'SAP 합계'
 check(!mes||line!=='SAP 합계',loc+' 예약된 라인명')
 const nums=vals.map(x=>{const v=String(x).trim();check(/^-?(?:\d+|\d{1,3}(?:,\d{3})+)(?:\.\d+)?$/.test(v),loc+' 숫자 오류');return Number(v.replaceAll(',',''))})
 const key=JSON.stringify([code,line]),sig=JSON.stringify([key,...nums])
 if(seen.has(sig))warnings.push(loc+' 중복 의심(포함)')
 seen.add(sig)
 if(!groups.has(key))groups.set(key,[code,line,...Array(5).fill(null)])
 if(!items.has(code))items.set(code,Array(5).fill(null))
 nums.forEach((n,j)=>{
 const k=j+(mes?0:3)
 if(d===date)raw[k]+=n
 groups.get(key)[k+2]+=n
 items.get(code)[k]+=n
 })
 }
 }
 return {items,rows:[...groups.values()].sort((a,b)=>a[0].localeCompare(b[0])||Number(a[1]==='SAP 합계')-Number(b[1]==='SAP 합계'))}
}
const {items,rows}=await read(date),old=(await read(prev)).items,changes=[]
for(const [code,v] of items){
 for(const k of [1,3,4]){
 const prior=old.get(code)?.[k],label=code+' '+headers[k+2]
 if(v[k]==null){warnings.push(label+' 누락');continue}
 if(prior==null||prior===0){warnings.push(label+' 전일 비교 불가');continue}
 const rate=(v[k]-prior)*100/Math.abs(prior)
 if(Math.abs(rate)>=10)changes.push(label+' '+(rate>0?'+':'')+rate.toFixed(1)+'%')
 }
}
for(const code of old.keys())if(!items.has(code))warnings.push(code+' 당일 누락')
const w=await load(template),s=w.worksheets.getItem(name),end=rows.length+4
check(JSON.stringify(s.getRange('A4:G4').values[0])===JSON.stringify(headers),'양식 열 확인')
s.getRange('A2').values=[[iso(date)+'    |    MES는 라인별, SAP는 품목별 합계입니다. 빈칸은 해당 없음입니다.']]
s.getRange('A5:G'+end).values=rows
rows.forEach((r,i)=>{if(r[1]==='SAP 합계')s.getRange('A'+(5+i)+':G'+(5+i)).format.fill='#E1F3F1'})
const fmt='#,##0.00;[Red](#,##0.00);0'
s.getRange('C5:G'+(end+1)).setNumberFormat(fmt)
s.getRange('A'+(end+1)).values=[['전체 합계']]
paint(s,'A'+(end+1)+':G'+(end+1),'#163552')
const a=w.worksheets.add('합계_대조표')
setup(a,'E','합계 대조  |  '+iso(date),['항목','원본 합계','보고서 합계','차이','일치 여부'])
a.getRange('A5:B9').values=raw.map((x,i)=>[headers[i+2],x])
a.getRange('B5:D9').setNumberFormat(fmt)
for(let i=0;i<5;i++){
 const c='CDEFG'[i],r=i+5
 s.getRange(c+(end+1)).formulas=[['=SUM('+c+'5:'+c+end+')']]
 a.getRange('C'+r+':E'+r).formulas=[["='일일실적'!"+c+(end+1),'=B'+r+'-C'+r,'=IF(D'+r+'=0,"일치","경고")']]
}
w.recalculate()
const diff=a.getRange('D5:D9').values.flat()
check(diff.every(Number.isFinite),'대조 수식 확인 필요')
const status=diff.every(x=>x===0)?'5개 항목 모두 일치':'경고 '+diff.map((x,i)=>x?headers[i+2]+' 차이 '+x:'').filter(Boolean).join(', ')
const summary=[iso(date)+' '+s.getRange('A1').values[0][0]+' · '+status,'전일 대비 ±10% 이상 · '+(changes.join(', ')||(warnings.length?'비교 가능한 항목 중 없음':'없음')),'누락·오류 · '+(warnings.join(', ')||'없음')].join('  \n')
const blob=await SpreadsheetFile.exportXlsx(w)
save(out,blob.data)
save(md,summary)
check(JSON.stringify(before)===JSON.stringify(stamp()),'입력 변경 감지')
console.log(summary,raw,diff,'입력 해시 및 수정시각 동일',before.length)

