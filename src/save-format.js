const format = 'hedgehog-garden/1';
const maxPortableSize = 24_000_000;
export const maxResource = 10_000_000_000;

function checksum(text) {
  let value = 2166136261;
  for (let index = 0; index < text.length; index++) value = Math.imul(value ^ text.charCodeAt(index),16777619);
  return (value >>> 0).toString(16);
}

export function encodeSave(state) {
  const bytes = new TextEncoder().encode(JSON.stringify(state));
  let body;
  if (typeof bytes.toBase64 === 'function') body = bytes.toBase64();
  else {
    const chunks = [];
    for (let offset = 0; offset < bytes.length; offset += 8192) chunks.push(String.fromCharCode.apply(null,bytes.subarray(offset,offset + 8192)));
    body = btoa(chunks.join(''));
  }
  return JSON.stringify({ format, body, check:checksum(body) });
}

export function decodeSave(raw) {
  if (typeof raw !== 'string' || raw.length > maxPortableSize) return null;
  const data = JSON.parse(raw);
  if (data?.format === undefined) return data;
  if (data.format !== format || typeof data.body !== 'string' || data.check !== checksum(data.body)) return null;
  let bytes;
  if (typeof Uint8Array.fromBase64 === 'function') bytes = Uint8Array.fromBase64(data.body);
  else {
    const binary = atob(data.body);
    bytes = new Uint8Array(binary.length);
    for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index);
  }
  return JSON.parse(new TextDecoder('utf-8',{fatal:true}).decode(bytes));
}

const validCount = count => Number.isSafeInteger(count) && count >= 0 && count <= maxResource;
export function validEstateStock(state) {
  if (!validCount(state.apples) || !validCount(state.trade.coins) || !validCount(state.trade.berries)) return false;
  const stocks = [state.industry.stock, ...state.industry.houses.map(site => site.stock),
    ...state.industry.warehouses.map(site => site.stock), ...state.trade.stalls.map(site => site.stock),
    ...state.industry.workshops.flatMap(site => [site.inputs,site.output])];
  return stocks.every(stock => !stock || Object.values(stock).every(validCount));
}
