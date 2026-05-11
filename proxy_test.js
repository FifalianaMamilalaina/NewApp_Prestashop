const http = require('http');

const options = {
  hostname: '127.0.0.1',
  port: 5173,
  path: '/api/products',
  method: 'GET',
  headers: {
    'Authorization': 'Basic ' + Buffer.from('M6T82N2LN31TDAL28D9NYJUURATUGI65:').toString('base64'),
    'Accept': 'application/xml'
  }
};

const req = http.request(options, (res) => {
  console.log(`STATUS: ${res.statusCode}`);
  let data = '';
  res.on('data', (chunk) => { data += chunk; });
  res.on('end', () => {
    console.log('RESPONSE:', data);
    process.exit(0);
  });
});

req.on('error', (e) => {
  console.error(`ERROR: ${e.message}`);
  process.exit(1);
});

req.end();
