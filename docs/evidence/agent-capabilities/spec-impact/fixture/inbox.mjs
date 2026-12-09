import {readNotifications} from './reader.mjs';
export const inbox=(path)=>readNotifications(path).filter(row=>!row.archived);
