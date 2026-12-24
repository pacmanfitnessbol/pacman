const { _electron: electron } = require('playwright');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); const errs = []; w.on('pageerror', e => errs.push(String(e))); await w.waitForTimeout(3000);
  for (const [W, H, n] of [[1280, 800, 'pc'], [412, 860, 'cel']]) { await w.setViewportSize({ width: W, height: H }); await w.evaluate(() => __p.ir('evaluacion')); await w.waitForTimeout(2500); await (await w.$('#saludo')).screenshot({ path: `/home/claude/canva/saludo-${n}.png` }); }
  console.log('ERRS', errs); await app.close();
})();
