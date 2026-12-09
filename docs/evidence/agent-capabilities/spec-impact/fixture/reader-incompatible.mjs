import {readFileSync} from 'node:fs';
export function readNotifications(path) {
 const data=JSON.parse(readFileSync(path,'utf8'));
 return data.items.map(row=>({id:row.id,text:row.text,archived:row.archived}));
}
