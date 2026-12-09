import {readNotifications} from './reader.mjs';
export const exportCsv=(path)=>readNotifications(path).map(row=>`${row.id},${row.text}`).join('\n');
