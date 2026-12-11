const QRCode = require('qrcode');

async function generateQrSvg(url) {
  return QRCode.toString(url, {
    type: 'svg',
    width: 720,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#0b2b33', light: '#fffdf8' },
  });
}

async function generateQrPng(url) {
  return QRCode.toBuffer(url, {
    type: 'png',
    width: 720,
    margin: 2,
    errorCorrectionLevel: 'M',
    color: { dark: '#0b2b33', light: '#fffdf8' },
  });
}

module.exports = { generateQrPng, generateQrSvg };
