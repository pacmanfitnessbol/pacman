const { _electron: electron } = require('playwright');
(async () => {
  const app = await electron.launch({ args: ['--no-sandbox', '.'], cwd: __dirname, env: { ...process.env, PACMAN_SITIO: 'http://localhost:1/' } });
  const w = await app.firstWindow(); await w.waitForTimeout(3000);
  for (const [W, n] of [[1280, 'pc'], [900, 'tab'], [800, 'tab2'], [412, 'cel']]) { await w.setViewportSize({ width: W, height: 700 }); await w.waitForTimeout(400); await w.screenshot({ path: `/home/claude/canva/nav-${n}.png`, clip: { x: 0, y: 0, width: W, height: 300 } }); }
  await app.close();
})();
