# Receipt reader dependencies

Billroom serves these packaged assets locally for browser-based receipt reading.

| Asset | Upstream package |
| --- | --- |
| Browser library and OCR worker | [Tesseract.js 6.0.1](https://github.com/naptha/tesseract.js/releases/tag/v6.0.1) |
| LSTM WebAssembly runtime | [tesseract.js-core 6.0.0](https://www.npmjs.com/package/tesseract.js-core/v/6.0.0) |
| English language data, integer model | [@tesseract.js-data/eng 1.0.0](https://www.npmjs.com/package/@tesseract.js-data/eng/v/1.0.0) |
| PDF viewer runtime, fonts and decoders | [PDF.js 5.4.624](https://github.com/mozilla/pdf.js/releases/tag/v5.4.624) |

The upstream license and attribution files accompany the assets. The English language data package points to the [Tesseract data repository](https://github.com/naptha/tessdata).
