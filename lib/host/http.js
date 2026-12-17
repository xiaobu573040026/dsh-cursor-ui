/**
 * 裸 http 工具。宿主只给 req/res，没有框架，这两个函数就是全部协议层。
 */

/** JSON 响应。 */
export function sendJson(res, status, value) {
  const text = JSON.stringify(value);
  res.statusCode = status;
  res.setHeader('content-type', 'application/json; charset=utf-8');
  res.setHeader('cache-control', 'no-store');
  res.end(text);
}

/** 读请求体，超限即拒绝（返回 null）。 */
export function readBody(req, limit) {
  return new Promise(resolveBody => {
    let size = 0;
    const chunks = [];
    let done = false;
    const finish = value => {
      if (!done) {
        done = true;
        resolveBody(value);
      }
    };
    req.on('data', chunk => {
      size += chunk.length;
      if (size > limit) {
        finish(null);
        try { req.destroy(); } catch { /* 已断开 */ }
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => finish(Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => finish(null));
  });
}
