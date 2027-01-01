const assets = new URL('./receipt-assets/', import.meta.url);
const MAX_PAGES = 12;
const MAX_PIXELS = 4_000_000;
const datePattern = /\b(?:\d{4}[-/.]\d{1,2}[-/.]\d{1,2}|\d{1,2}[-/.]\d{1,2}[-/.](?:\d{4}|\d{2})|\d{1,2}[- ](?:jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*[- ](?:\d{4}|\d{2}))\b/i;
const monthNames = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec'];
const heading = /\b(?:tax invoice|retail invoice|sales invoice|purchase receipt|cash receipt|cash memo|bill of supply|sale bill|sales bill|invoice|receipt)\b/i;
const tableHeading = /\b(?:qty|quantity)\b.*\b(?:amount|rate|price|total)\b|\b(?:items?|description|particulars|products?|services?)\b.*\b(?:qty|quantity|amount|rate|price|charges)\b/i;
const nonPurchase = /\b(?:pro\s*forma invoice|purchase order|quotation|delivery challan|delivery note|packing list|bank statement|salary slip|payslip|card transaction slip|payment successful|transfer successful|payment receipt)\b/i;
const summaryLine = /^(?:\W*)(?:sub\s*[- ]?total|grand\s+total|net\s+(?:amount|payable|total)|total\b|amount\s+(?:due|paid|payable)|balance\b|round(?:ing|[- ]?off)|discount\b|gst\b|cgst\b|sgst\b|igst\b|tax\b|cash\b|change\b|payment\b|tender\b|card\b|credit\b|debit\b|upi\b|thank\b|page\b|coupon\b|delivery (?:charge|fee)|shipping\b|packing charge|platform fee|handling (?:charge|fee)|service fee|(?:base|ride|trip) fare|transport(?:ation)? charge|freight charge)/i;
const detailsLine = /\b(?:invoice|receipt|cash memo|bill of supply|gstin|pin code|phone|mobile|tel|address|email|www\.|date|cashier|terminal|customer|hsn|gst|tax)\b/i;
const amountToken = /(?:₹\s*|\b(?:INR|Rs)\.?\s*)?(-?\d[\d,]*(?:\.\d{1,2})?)\s*$/i;
const unitPattern = 'pcs?|pieces?|ea|nos?|packs?|box(?:es)?|bags?|kg|gm?|g|lit(?:re|er)s?|ml|ltr|l|sets?|units?';
const numeric = '[\\d,]+(?:\\.\\d+)?';

function displayText(value) {
  return value.replace(/\s+/g, ' ').trim();
}

function number(value) {
  const text = String(value).trim().replace(/,/g, '');
  if (!/^\d+(?:\.\d+)?$/.test(text)) return '';
  const parsed = Number(text);
  return Number.isFinite(parsed) && parsed <= 999999999 ? String(parsed) : '';
}

function isoDate(value) {
  if (!value) return '';
  const parts = value.split(/[-/. ]+/);
  const [first, middle, last] = parts;
  const year = first.length === 4 ? Number(first) : Number(last) + (last.length === 2 ? 2000 : 0);
  const month = /^[a-z]/i.test(middle) ? monthNames.indexOf(middle.slice(0, 3).toLowerCase()) + 1 : Number(middle);
  const day = Number(first.length === 4 ? last : first);
  if (year < 1900 || month < 1 || month > 12 || day < 1 || day > 31) return '';
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCMonth() !== month - 1) return '';
  return date.toISOString().slice(0, 10);
}

function endingAmount(line) {
  const found = line.match(amountToken);
  return found ? number(found[1]) : '';
}

function receiptTotal(lines) {
  const labels = [
    /\b(?:grand total|net payable|net total|total payable|total due|amount payable|amount due|invoice total|bill total|final fare)\b/i,
    /^\s*(?:total(?: amount| paid| fare| charges)?|net amount|amount (?:paid|charged)|fare paid|you paid)\b/i,
  ];
  for (const label of labels) {
    for (let index = lines.length - 1; index >= 0; index -= 1) {
      const line = lines[index];
      if (!label.test(line) || /\b(?:sub[\s-]*total|total\s+(?:cgst|sgst|igst|tax(?:es)?|discount|quantity|qty|items|units|products|savings))\b/i.test(line)) continue;
      const amount = endingAmount(line);
      if (amount) return amount;
      if (/^\s*(?:₹|INR|Rs\.?)?\s*[\d,.]+\s*$/i.test(lines[index + 1] || '')) {
        return endingAmount(lines[index + 1]);
      }
    }
  }
  return '';
}

function billReference(lines, documentLabels) {
  const labels = documentLabels.join('|');
  const tagged = new RegExp(String.raw`\b(?:${labels})\s*(?:no\.?|number|#|id|ref(?:erence)?\.?)\s*[:#-]?\s*([a-z0-9][a-z0-9/.-]{0,60})`, 'i');
  const marked = new RegExp(String.raw`\b(?:${labels})\s*:\s*([a-z0-9][a-z0-9/.-]{0,60})`, 'i');
  return lines.map((line) => (line.match(tagged) || line.match(marked))?.[1] || '')
    .find((value) => /\d/.test(value)) || '';
}

function serviceDetails(lines, total, bookingReference) {
  const text = lines.join('\n');
  const ride = /\b(?:ride|trip|taxi|auto rickshaw|cab fare|rapido|uber)\b/i.test(text);
  const delivery = /\b(?:courier|logistics|consignment|shipment|delivery (?:service|invoice)|moving service|porter|waybill|awb)\b/i.test(text);
  if (!total || (!ride && !delivery)) return null;
  const hasServiceCharge = lines.some((line) => /\b(?:ride fare|trip fare|base fare|fare breakdown|delivery fee|delivery charge|transport(?:ation)? charge|freight charge|service description)\b/i.test(line));
  if (!hasServiceCharge && !(bookingReference && /\b(?:ride receipt|trip receipt|service invoice|delivery invoice)\b/i.test(text))) return null;
  if (!bookingReference && !heading.test(text)) return null;
  const serviceLine = lines.find((line) => /^(?:service description|service type|ride type|vehicle type)\s*:/i.test(line));
  const description = serviceLine ? displayText(serviceLine.replace(/^[^:]+:\s*/, '')) : '';
  return { name: description || (ride ? 'Ride service' : 'Delivery service'), quantity: bookingReference ? '1' : '', unit: '', price: '', kind: 'service' };
}

function itemKind(name, serviceDocument) {
  if (serviceDocument || /\b(?:consultation|installation|labou?r|subscription|diagnostic fee|service fee|repair service|delivery service|courier service|ride service|transportation service)\b/i.test(name)) {
    return 'service';
  }
  return 'product';
}

function tableColumns(line) {
  const cells = line.split(/(?:\t+| {2,})/).map((cell) => cell.trim());
  const name = cells.findIndex((cell) => /^(?:items?(?: name| description)?|description|particulars|products?(?: name)?|services?(?: description)?)$/i.test(cell));
  const quantity = cells.findIndex((cell) => /^(?:qty\.?|quantity)(?:\s*\([^)]+\))?$/i.test(cell));
  const price = cells.findIndex((cell) => /^(?:(?:unit\s+)?(?:price|rate)|price\s+each)(?:\s*\([^)]+\))?$/i.test(cell));
  return cells.length > 1 && name >= 0 && (quantity >= 0 || price >= 0) ? { length: cells.length, name, quantity, price } : null;
}

function alignedItem(line, columns) {
  if (!columns) return null;
  const cells = line.split(/(?:\t+| {2,})/).map((cell) => cell.trim());
  if (cells.length !== columns.length) return null;
  const quantityCell = cells[columns.quantity] || '';
  const quantityMatch = quantityCell.match(new RegExp(String.raw`^(${numeric})(?:\s*(${unitPattern}))?$`, 'i'));
  const priceCell = cells[columns.price] || '';
  const price = /^(?:₹\s*|(?:Rs\.?|INR)\s*)?[\d,.]+$/i.test(priceCell) ? endingAmount(priceCell) : '';
  if (!quantityMatch && !price) return null;
  return { name: cells[columns.name], quantity: number(quantityMatch?.[1] || ''), unit: quantityMatch?.[2] || '', price };
}

function receiptItems(lines) {
  const header = lines.findIndex((line) => tableHeading.test(line));
  const start = header >= 0 ? header + 1 : Math.max(0, lines.findIndex((line) => datePattern.test(line)) + 1);
  const rows = [];
  const withColumns = new RegExp(String.raw`^(.+?)\s+(${numeric})(?:\s*(${unitPattern}))?\s+(?:₹\s*)?(${numeric})\s+(?:₹\s*)?(${numeric})$`, 'i');
  const explicitQuantity = new RegExp(String.raw`^(.+?)\s+(${numeric})(?:\s*(${unitPattern}))?\s*[@x×]\s*(?:₹\s*)?(${numeric})(?:\s+(?:₹\s*)?(${numeric}))?$`, 'i');
  const quantityAndTotal = new RegExp(String.raw`^(.+?)\s+(${numeric})(?:\s*(${unitPattern}))?\s+(?:₹\s*)?(${numeric})$`, 'i');
  const nextLineQuantity = new RegExp(String.raw`^(?:qty\.?|quantity)\s*[:x×]?\s*(${numeric})(?:\s*(${unitPattern})\b)?(?:\s|$)`, 'i');
  let activeHeader = header >= 0 ? lines[header] : '';
  let columnLayout = tableColumns(activeHeader);
  let afterTotal = false;
  const hasBillHeading = heading.test(lines.slice(0, 8).join(' '));
  for (let index = start; index < lines.length; index += 1) {
    const line = lines[index];
    if (tableHeading.test(line)) {
      activeHeader = line;
      columnLayout = tableColumns(line);
      afterTotal = false;
      continue;
    }
    if (summaryLine.test(line)) {
      if (rows.length && /^(?:\W*)(?:grand\s+total|net\s+(?:amount|payable|total)|total\b)/i.test(line)) afterTotal = true;
      continue;
    }
    if (afterTotal || detailsLine.test(line) || datePattern.test(line)) continue;
    const headerHasQuantity = /\b(?:qty|quantity)\b/i.test(activeHeader);
    const headerHasPrice = /\b(?:rate|unit price|price each)\b/i.test(activeHeader);
    const explicit = line.match(explicitQuantity);
    const columns = line.match(withColumns);
    const shortColumns = headerHasQuantity && line.match(quantityAndTotal);
    const splitQuantity = lines[index + 1]?.match(nextLineQuantity);
    const aligned = alignedItem(line, columnLayout);
    let item;
    if (aligned) {
      item = aligned;
    } else if (explicit) {
      item = { name: explicit[1], quantity: number(explicit[2]), unit: explicit[3] || '', price: number(explicit[4]) };
    } else if (columns && (headerHasQuantity || columns[3])) {
      const quantity = number(columns[2]);
      const price = number(columns[4]);
      const total = number(columns[5]);
      if (!quantity || !price || !total || Math.abs(Number(quantity) * Number(price) - Number(total)) > 0.05) continue;
      item = { name: columns[1], quantity, unit: columns[3] || '', price };
    } else if (shortColumns && !headerHasPrice) {
      item = { name: shortColumns[1], quantity: number(shortColumns[2]), unit: shortColumns[3] || '', price: '' };
    } else if (splitQuantity && !nextLineQuantity.test(line) && /[a-z]{2}/i.test(line)) {
      item = { name: line, quantity: number(splitQuantity[1]), unit: splitQuantity[2] || '', price: '' };
      index += 1;
    } else if ((activeHeader || hasBillHeading) && endingAmount(line) && /(?:\d\.\d{2}|₹\s*\d|\bRs\.?\s*\d)\s*$/i.test(line)) {
      item = { name: line.replace(amountToken, ''), quantity: '', unit: '', price: '' };
    }
    if (!item) continue;
    item.name = displayText(item.name.replace(/^[*#]\s*/, ''));
    if (!/[a-z]{2}/i.test(item.name) || item.name.length > 160) continue;
    rows.push(item);
    if (rows.length >= 150) break;
  }
  return rows;
}

export function parseReceiptText(text) {
  const lines = text.split(/\r?\n/).map((line) => line.replace(/\u00a0/g, ' ').trim()).filter(Boolean);
  const content = lines.join('\n');
  const unreadable = { classification: 'unreadable', warnings: [] };
  const unrelated = { classification: 'not_receipt', warnings: [] };
  if ((content.match(/[a-z0-9]/gi) || []).length < 20) return unreadable;
  const candidateDate = lines.find((line) => /\b(?:invoice|purchase|bill|order|ride|trip|booking|delivery)\s+date\b/i.test(line) && datePattern.test(line)) ||
    lines.find((line) => /^\s*date\b/i.test(line) && datePattern.test(line)) ||
    lines.find((line) => datePattern.test(line));
  const date = isoDate(candidateDate?.match(datePattern)?.[0]);
  const printedTotal = receiptTotal(lines);
  const bookingReference = billReference(lines, ['order', 'ride', 'trip', 'booking', 'delivery', 'shipment', 'consignment', 'tracking', 'waybill', 'awb']);
  const reference = billReference(lines, ['invoice', 'receipt', 'bill']) || bookingReference;
  const items = receiptItems(lines);
  const service = serviceDetails(lines, printedTotal, bookingReference);
  if (!items.length && service) items.push(service);
  const hasHeading = heading.test(content);
  const hasTable = lines.some((line) => tableHeading.test(line));
  const printedTax = /\b(?:GSTIN|CGST|SGST|IGST|VAT)\b/i.test(content);
  const billSignals = [date, reference, printedTotal, hasTable, printedTax, items.length].filter(Boolean).length;
  if (nonPurchase.test(lines.slice(0, 8).join(' ')) &&
      !((hasTable || service) && items.length && printedTotal && /\b(?:tax invoice|sales invoice|ride receipt|trip receipt|delivery invoice)\b/i.test(content))) return unrelated;
  if (!((hasHeading && billSignals >= 2) || (printedTotal && (date || reference) && (items.length || (hasTable && printedTax))))) {
    return hasHeading && billSignals ? unreadable : unrelated;
  }
  const seller = lines.find((line) => /^(?:(?:sold|issued|billed|provided)\s+by|merchant|service provider)\s*:/i.test(line));
  const tableStart = lines.findIndex((line) => tableHeading.test(line));
  const shop = seller?.replace(/^[^:]+:\s*/, '') || lines.slice(0, tableStart < 0 ? 7 : Math.min(7, tableStart)).find(
    (line) => !heading.test(line) && !detailsLine.test(line) && !summaryLine.test(line) &&
      !datePattern.test(line) && !/^\d|@|https?:|[|]{2}/i.test(line) &&
      !items.some((item) => line.toLowerCase().startsWith(item.name.toLowerCase())) &&
      line.length <= 100 && /[a-z]{3}/i.test(line) && !tableHeading.test(line) &&
      !/^(?:order|ride|trip|booking|delivery|shipment|tracking|consignment)\s*(?:id|no\.?|number|#|ref)/i.test(line),
  ) || '';
  const foreignCurrency = /(?:\b(?:USD|EUR|GBP|AED|CAD|AUD)\s*\d|\btotal[^\n]*(?:[$€£]|\b(?:USD|EUR|GBP|AED|CAD|AUD)\b))/i.test(content);
  const warnings = [];
  if (foreignCurrency) {
    warnings.push('The bill appears to use a currency other than INR. Amounts are blank.');
    items.forEach((item) => { item.price = ''; });
  }
  if (!items.length) warnings.push('No items or services could be read confidently. Add them before saving.');
  else if (items.some((item) => !item.quantity)) warnings.push('Some quantities were unclear. Check the item rows.');
  const serviceDocument = Boolean(service && !hasTable) ||
    /\b(?:ride receipt|trip receipt|delivery invoice|transport invoice|service invoice)\b/i.test(lines.slice(0, 8).join(' '));
  return {
    classification: 'receipt', shop: displayText(shop), date, reference, total: foreignCurrency ? '' : printedTotal,
    items: items.map((item) => ({ ...item, kind: item.kind || itemKind(item.name, serviceDocument) })),
    warnings,
  };
}

function loadOcrScript() {
  if (globalThis.Tesseract) return Promise.resolve();
  return new Promise((resolve, reject) => {
    const script = document.createElement('script');
    script.src = new URL('tesseract.min.js', assets).href;
    script.onload = resolve;
    script.onerror = () => { script.remove(); reject(new Error('The receipt reader could not load. Try again.')); };
    document.head.append(script);
  });
}

function imageCanvas(width, height) {
  const scale = Math.min(1, Math.sqrt(MAX_PIXELS / (width * height)));
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.floor(width * scale));
  canvas.height = Math.max(1, Math.floor(height * scale));
  return canvas;
}

function pdfLines(items) {
  let line = '';
  let lastY;
  let lastEnd;
  const lines = [];
  for (const item of items) {
    if (!item.str?.trim()) continue;
    const y = item.transform[5];
    if (line && Math.abs(y - lastY) > 3) {
      lines.push(line);
      line = '';
    }
    const x = item.transform[4];
    const gap = x - lastEnd;
    const separator = gap > Math.max(8, Math.abs(item.transform[0]) * 0.85) ? '\t' : ' ';
    line += (line ? separator : '') + item.str.trim();
    lastEnd = x + item.width;
    lastY = y;
  }
  if (line) lines.push(line);
  return lines.join('\n');
}

export async function readReceipt(files) {
  let ocr;
  let pagesRead = 0;
  let technicalErrors = 0;
  const documents = [];
  async function recognize(canvas) {
    if (!ocr) {
      await loadOcrScript();
      ocr = await globalThis.Tesseract.createWorker('eng', 1, {
        workerPath: new URL('worker.min.js', assets).href,
        corePath: new URL('tesseract-core-lstm.wasm.js', assets).href,
        langPath: assets.href,
      });
      await ocr.setParameters({ tessedit_pageseg_mode: '4', preserve_interword_spaces: '1' });
    }
    return (await ocr.recognize(canvas)).data.text;
  }
  try {
    for (const file of files) {
      const pages = [];
      try {
        if (file.type === 'application/pdf' || /\.pdf$/i.test(file.name)) {
          const pdfjs = await import(new URL('pdf.min.mjs', assets).href);
          pdfjs.GlobalWorkerOptions.workerSrc = new URL('pdf.worker.min.mjs', assets).href;
          const task = pdfjs.getDocument({ data: await file.arrayBuffer(), isEvalSupported: false,
            wasmUrl: new URL('pdf-wasm/', assets).href, standardFontDataUrl: new URL('pdf-fonts/', assets).href });
          try {
            const document = await task.promise;
            if (pagesRead + document.numPages > MAX_PAGES) return { classification: 'page_limit', warnings: [] };
            for (let index = 1; index <= document.numPages; index += 1) {
              const page = await document.getPage(index);
              let text = pdfLines((await page.getTextContent()).items);
              if ((text.match(/[a-z0-9]/gi) || []).length < 30) {
                const viewport = page.getViewport({ scale: 2 });
                const canvas = imageCanvas(viewport.width, viewport.height);
                const scale = canvas.width / viewport.width;
                await page.render({ canvas, canvasContext: canvas.getContext('2d'), viewport,
                  transform: scale === 1 ? null : [scale, 0, 0, scale, 0, 0] }).promise;
                text = await recognize(canvas);
              }
              pages.push(text);
            }
            pagesRead += document.numPages;
          } finally {
            await task.destroy().catch(() => {});
          }
        } else {
          if (pagesRead >= MAX_PAGES) return { classification: 'page_limit', warnings: [] };
          const image = await createImageBitmap(file);
          try {
            const canvas = imageCanvas(image.width, image.height);
            canvas.getContext('2d').drawImage(image, 0, 0, canvas.width, canvas.height);
            pages.push(await recognize(canvas));
            pagesRead += 1;
          } finally {
            image.close();
          }
        }
      } catch {
        technicalErrors += 1;
      }
      documents.push(pages.join('\n'));
    }
  } finally {
    await ocr?.terminate();
  }
  if (technicalErrors || documents.some((text) => !text.trim())) return { classification: 'unreadable', warnings: [] };
  const combined = parseReceiptText(documents.join('\n'));
  if (documents.length > 1 && combined.classification === 'receipt' &&
      documents.some((text) => parseReceiptText(text).classification === 'not_receipt' &&
        !/(?:₹|\b(?:INR|total|[a-z][a-z ]+\s+\d+\.\d{2})\b)/i.test(text))) {
    return { classification: 'not_receipt', warnings: [] };
  }
  return combined;
}
