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

/** 读请求体，超限即拒绝（返回 null）。
 *  9.9.9：超限后不再 req.destroy() —— 销毁 socket 会让 handler 的 413 响应写不回去，
 *  客户端只看到连接重置（fetch failed）。现在改为丢弃剩余 chunk、等 end 再 resolve(null)，
 *  连接保持可写，413 JSON 能送达。 */
export function readBody(req, limit) {
  return new Promise(resolveBody => {
    let size = 0;
    let over = false;
    const chunks = [];
    let done = false;
    const finish = value => {
      if (!done) {
        done = true;
        resolveBody(value);
      }
    };
    req.on('data', chunk => {
      if (over) return; // 超限后丢弃剩余数据，保持连接
      size += chunk.length;
      if (size > limit) {
        over = true;
        chunks.length = 0;
        return; // 等 end 才 resolve(null)：提前回响应 + 请求未读完，Node 会关连接
      }
      chunks.push(chunk);
    });
    req.on('end', () => finish(over ? null : Buffer.concat(chunks).toString('utf8')));
    req.on('error', () => finish(null));
  });
}
