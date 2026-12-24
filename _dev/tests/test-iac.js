const { _electron: electron } = require('playwright');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  await w.evaluate(() => __p.ir('ajustes')); await w.waitForTimeout(600);
  console.log('card', (await w.textContent('#aj-iac')).slice(0, 120));
  await w.screenshot({ path: '/home/claude/canva/iac.png', fullPage: false });
  console.log('ERRS', errs); await app.close();
})();
