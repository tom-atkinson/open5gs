const http2 = require('http2');

const AMF_SBI = process.env.OPEN5GS_AMF_SBI ||
  'http://127.0.0.5:7777';

function forceReregistration(imsi) {
  if (
    typeof imsi !== 'string' ||
    !/^\d{5,15}$/.test(imsi)
  ) {
    return Promise.reject(new Error('Invalid IMSI'));
  }

  const supi = `imsi-${imsi}`;

  const payload = JSON.stringify({
    deregReason: 'REREGISTRATION_REQUIRED',
    accessType: '3GPP_ACCESS'
  });

  return new Promise((resolve, reject) => {
    const client = http2.connect(AMF_SBI);

    let settled = false;
    let timer;
    let status = null;

    function finish(error, result) {
      if (settled) return;

      settled = true;
      clearTimeout(timer);
      client.destroy();

      if (error) {
        reject(error);
      } else {
        resolve(result);
      }
    }

    timer = setTimeout(() => {
      finish(new Error('AMF request timed out'));
    }, 5000);

    client.on('error', error => {
      finish(error);
    });

    const request = client.request({
      ':method': 'POST',
      ':path': `/namf-callback/v1/${supi}/dereg-notify`,
      'content-type': 'application/json',
      'content-length': Buffer.byteLength(payload)
    });

    request.on('response', headers => {
      status = headers[':status'];
    });

    request.on('data', () => {});

    request.on('error', error => {
      finish(error);
    });

    request.on('end', () => {
      finish(null, {
        accepted: status === 204,
        status,
        imsi,
        action: 'force-reregistration'
      });
    });

    request.end(payload);
  });
}

module.exports = {
  forceReregistration
};
