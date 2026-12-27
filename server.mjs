import http from 'node:http';
import {handleRequest,startDesktopReminders} from './app-server.mjs';
startDesktopReminders();
const server=http.createServer(handleRequest);
server.listen(Number(process.env.PORT || 3000),'127.0.0.1',()=>console.log('Personal Health Manager running at http://localhost:'+server.address().port));
