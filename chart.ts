import {Period,PeriodRange} from './period';

type Log={consumed_at?:string|null,created_at:string,quantity?:number|null};
type Unit='hour'|'day'|'month'|'year';
export type ChartBucket={start:Date,end:Date,label:string,description:string,value:number};

// Open-ended ranges use the extent of available entries, keeping a useful
// one-day axis when the selected interval has no entries.
export function consumptionChart(period:Period,range:PeriodRange,logs:Log[],now=new Date()):{unit:Unit,buckets:ChartBucket[]}|null{
 if(!range.valid)return null;
 const times=logs.map(x=>new Date(x.consumed_at||x.created_at).getTime()).filter(Number.isFinite);
 const today=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 let start=range.start?new Date(range.start):times.length?new Date(Math.min(...times)):new Date(range.end||today);
 let end=range.end?new Date(range.end):times.length?new Date(Math.max(...times)):new Date(today);
 if(!range.start)start.setHours(0,0,0,0);
 if(!range.end){end.setHours(0,0,0,0);end.setDate(end.getDate()+1)}
 if(start>=end){if(!range.start){start=new Date(end);start.setDate(start.getDate()-1)}else{end=new Date(start);end.setDate(end.getDate()+1)}}
 const days=(end.getTime()-start.getTime())/86400000;
 const unit:Unit=period==='day'?'hour':period==='week'||period==='month'?'day':period==='year'?'month':days<=1.1?'hour':days<=62?'day':days<=731?'month':'year';
 const cursor=new Date(start);
 if(unit==='month')cursor.setDate(1);
 if(unit==='year')cursor.setMonth(0,1);
 if(unit!=='hour')cursor.setHours(0,0,0,0);
 const yearStep=unit==='year'?Math.max(1,Math.ceil((end.getFullYear()-cursor.getFullYear()+1)/50)):1;
 const buckets:ChartBucket[]=[];
 while(cursor<end){
  const a=new Date(cursor),b=new Date(cursor);
  if(unit==='hour')b.setTime(b.getTime()+3600000);
  if(unit==='day')b.setDate(b.getDate()+1);
  if(unit==='month')b.setMonth(b.getMonth()+1);
  if(unit==='year')b.setFullYear(b.getFullYear()+yearStep);
  const label=unit==='hour'?a.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}):unit==='day'?(period==='week'?a.toLocaleDateString('ru-RU',{weekday:'short'}):String(a.getDate())):unit==='month'?a.toLocaleDateString('ru-RU',{month:'short',...(days>366?{year:'2-digit'}:{})}):String(a.getFullYear());
  const description=unit==='hour'?a.toLocaleString('ru-RU',{day:'numeric',month:'long',hour:'2-digit',minute:'2-digit'}):unit==='day'?a.toLocaleDateString('ru-RU',{day:'numeric',month:'long',year:'numeric'}):unit==='month'?a.toLocaleDateString('ru-RU',{month:'long',year:'numeric'}):yearStep===1?String(a.getFullYear()):`${a.getFullYear()}–${b.getFullYear()-1}`;
  buckets.push({start:a,end:b,label,description,value:0});cursor.setTime(b.getTime());
 }
 for(const log of logs){const t=new Date(log.consumed_at||log.created_at).getTime();if(!Number.isFinite(t)||t<start.getTime()||t>=end.getTime())continue;const bucket=buckets.find(x=>t>=x.start.getTime()&&t<x.end.getTime());if(bucket)bucket.value+=log.quantity??1}
 return {unit,buckets};
}
