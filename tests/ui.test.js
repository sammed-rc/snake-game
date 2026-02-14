const puppeteer = require('puppeteer');
const { spawn } = require('child_process');

const PORT = process.env.UI_TEST_PORT || 4000;
const URL = `http://localhost:${PORT}`;
let serverProcess;

function waitForServer(timeout = 5000) {
  const start = Date.now();
  return new Promise((resolve, reject) => {
    (function ping() {
      fetch(URL).then(r => resolve()).catch(() => {
        if (Date.now() - start > timeout) return reject(new Error('Server did not start')); 
        setTimeout(ping, 100);
      });
    })();
  });
}

beforeAll(async () => {
  serverProcess = spawn(process.execPath, ['server.js'], { cwd: process.cwd(), env: { ...process.env, PORT } , stdio: 'inherit' });
  await waitForServer(8000);
});

afterAll(() => {
  if (serverProcess) serverProcess.kill();
});

test('Modal shows and animates; delete account via UI', async () => {
  const browser = await puppeteer.launch({ args: ['--no-sandbox','--disable-setuid-sandbox'] });
  const page = await browser.newPage();
  await page.goto(URL, { waitUntil: 'networkidle2' });

  // register
  await page.type('#authUser', 'uiuser');
  await page.type('#authPass', 'ui-pass-123');
  await page.click('#registerBtn');
  await page.waitForSelector('#userInfo', { visible: true });

  // go to account
  await page.click('#accountLink');
  await page.waitForNavigation({ waitUntil: 'networkidle2' });
  expect(page.url()).toContain('/account.html');

  // click delete to open modal and verify show class appears
  await page.click('#deleteAccountBtn');
  await page.waitForSelector('#modal', { visible: true });
  const hasShow = await page.$eval('#modal', el => el.classList.contains('show'));
  expect(hasShow).toBe(true);

  // cancel and re-open
  await page.click('#cancelDelete');
  await page.waitForSelector('#modal.hidden', { visible: true });
  await page.click('#deleteAccountBtn');
  await page.waitForSelector('#modal.show', { visible: true });

  // confirm delete
  await page.type('#confirmPass', 'ui-pass-123');
  await page.click('#confirmDelete');
  await page.waitForNavigation({ waitUntil: 'networkidle2' });
  expect(page.url()).toBe(URL + '/');

  await browser.close();
}, 20000);