export type Period='day'|'week'|'month'|'year'|'custom';
export type PeriodRange={start:Date|null,end:Date|null,valid:boolean};

// Boundaries use the viewer's local calendar. The end is exclusive, including
// the whole chosen final date even across daylight-saving transitions.
export function periodRange(period:Period,offset:number,from:string,to:string,now=new Date()):PeriodRange{
 const parse=(value:string):Date|null=>{if(!value)return null;const m=/^(\d{4})-(\d{2})-(\d{2})$/.exec(value);if(!m)return null;const y=Number(m[1]),month=Number(m[2]),day=Number(m[3]),d=new Date(y,month-1,day);return d.getFullYear()===y&&d.getMonth()===month-1&&d.getDate()===day?d:null};
 if(period==='custom'){
  const start=parse(from),last=parse(to),end=last?new Date(last):null;
  if(end)end.setDate(end.getDate()+1);
  return {start,end,valid:(!from||!!start)&&(!to||!!last)&&(!start||!last||start<=last)};
 }
 const start=new Date(now.getFullYear(),now.getMonth(),now.getDate());
 if(period==='day')start.setDate(start.getDate()+offset);
 if(period==='week')start.setDate(start.getDate()-((start.getDay()+6)%7)+offset*7);
 if(period==='month'){start.setDate(1);start.setMonth(start.getMonth()+offset)}
 if(period==='year'){start.setMonth(0,1);start.setFullYear(start.getFullYear()+offset)}
 const end=new Date(start);
 if(period==='day')end.setDate(end.getDate()+1);
 if(period==='week')end.setDate(end.getDate()+7);
 if(period==='month')end.setMonth(end.getMonth()+1);
 if(period==='year')end.setFullYear(end.getFullYear()+1);
 return {start,end,valid:true};
}
export function includesDate(range:PeriodRange,date:string):boolean{
 const time=new Date(date).getTime();
 return range.valid&&Number.isFinite(time)&&(!range.start||time>=range.start.getTime())&&(!range.end||time<range.end.getTime());
}

