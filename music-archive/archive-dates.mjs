// Preserve source date precision. Bounds are derived for comparison only, never stored as observed dates.
export function dateBounds(value){
 if(typeof value!=="string"||!/^\d{4}(?:-\d{2}(?:-\d{2})?)?$/.test(value))return null;
 const [y,m,d]=value.split("-").map(Number);
 if(y<1||y>9999||m!==undefined&&(m<1||m>12))return null;
 const leap=y%4===0&&(y%100!==0||y%400===0);
 const days=m===2?(leap?29:28):[4,6,9,11].includes(m)?30:31;
 if(d!==undefined&&(d<1||d>days))return null;
 const year=value.slice(0,4),month=value.slice(0,7);
 return d!==undefined?{precision:"day",start:value,end:value}:m!==undefined?{precision:"month",start:month+"-01",end:month+"-"+days}:{precision:"year",start:year+"-01-01",end:year+"-12-31"};
}
export const validArchiveDate=x=>dateBounds(x)!==null;
export function dateGapDays(a,b){
 const x=dateBounds(a),y=dateBounds(b);
 if(!x||!y)return null;
 if(x.end>=y.start&&y.end>=x.start)return 0;
 const [before,after]=x.end<y.start?[x.end,y.start]:[y.end,x.start];
 return (Date.parse(after+"T00:00:00Z")-Date.parse(before+"T00:00:00Z"))/86400000;
}
export function definitelyAfter(a,b){
 const x=dateBounds(a),y=dateBounds(b);
 return !!(x&&y&&x.start>y.end);
}
