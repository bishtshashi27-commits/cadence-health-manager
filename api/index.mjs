import { handleRequest } from '../app-server.mjs';

export default async function handler(req, res) {
  const url = new URL(req.url, 'http://localhost');
  const route = url.searchParams.get('route');
  const group = url.searchParams.get('group');
  const action = url.searchParams.get('action');
  if (route || (group && action)) {
    url.pathname = '/api/' + (route || group + '/' + action);
    for (const key of ['route', 'group', 'action']) url.searchParams.delete(key);
    req.url = url.pathname + url.search;
  }
  return handleRequest(req, res);
}
