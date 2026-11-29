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
  const chunks = [];
  for (let offset = 0; offset < bytes.length; offset += 8192) chunks.push(String.fromCharCode(...bytes.subarray(offset,offset + 8192)));
  const body = btoa(chunks.join(''));
  return JSON.stringify({ format, body, check:checksum(body) });
}

export function decodeSave(raw) {
  if (typeof raw !== 'string' || raw.length > maxPortableSize) return null;
  const data = JSON.parse(raw);
  if (data?.format === undefined) return data;
  if (data.format !== format || typeof data.body !== 'string' || data.check !== checksum(data.body)) return null;
  const bytes = Uint8Array.from(atob(data.body),letter => letter.charCodeAt(0));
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
