import {readFileSync} from 'node:fs';
export function readNotifications(path) {
 const data=JSON.parse(readFileSync(path,'utf8'));
 return (data.notifications ?? data.items).map(row=>({id:row.id,text:row.message??row.text,archived:row.archived}));
}
