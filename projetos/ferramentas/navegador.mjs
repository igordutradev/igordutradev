// Conversa com o Chrome que já vem na máquina do GitHub, sem instalar nada.
import { spawn } from 'node:child_process';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
const dorme = ms => new Promise(r => setTimeout(r, ms));
export async function abre() {
  const pasta = fs.mkdtempSync(path.join(os.tmpdir(), 'chrome-')), arq = path.join(pasta, 'DevToolsActivePort');
  let proc;
  for (const extra of [[], ['--no-sandbox']]) {
    proc = spawn(process.env.CHROME || 'google-chrome', ['--headless=new', '--remote-debugging-port=0', '--hide-scrollbars', '--mute-audio', '--no-first-run', `--user-data-dir=${pasta}`, ...extra, 'about:blank'], { stdio: 'ignore' });
    let morto = false; proc.on('exit', () => { morto = true; }); proc.on('error', () => { morto = true; });
    for (let i = 0; i < 75 && !morto && !fs.existsSync(arq); i++) await dorme(200);
    if (!morto && fs.existsSync(arq)) break; proc.kill(); proc = null;
  }
  if (!proc) throw new Error('o Chrome não abriu'); await dorme(200);
  const [porta, rota] = fs.readFileSync(arq, 'utf8').trim().split('\n'), ws = new WebSocket(`ws://127.0.0.1:${porta}${rota}`);
  await new Promise((r, x) => { ws.onopen = r; ws.onerror = () => x(new Error('sem conversa com o Chrome')); });
  let n = 0; const espera = new Map(), ouve = new Set();
  ws.onmessage = e => { const m = JSON.parse(e.data); if (m.id) { const p = espera.get(m.id); espera.delete(m.id); m.error ? p.x(new Error(m.error.message)) : p.r(m.result); } else ouve.forEach(f => f(m)); };
  const manda = (method, params = {}, sessionId) => new Promise((r, x) => { const id = ++n; espera.set(id, { r, x }); ws.send(JSON.stringify({ id, method, params, sessionId })); setTimeout(() => { if (espera.delete(id)) x(new Error('demorou demais: ' + method)); }, 45000).unref(); });
  return {
    async aba(w, h, escala = 1, celular = false) {
      const { targetId } = await manda('Target.createTarget', { url: 'about:blank' }), { sessionId: s } = await manda('Target.attachToTarget', { targetId, flatten: true }), c = (m, p) => manda(m, p, s);
      await c('Page.enable'); await c('Runtime.enable'); await c('Network.enable');
      const tela = (W, H) => c('Emulation.setDeviceMetricsOverride', { width: W, height: H, deviceScaleFactor: escala, mobile: celular });
      await tela(w, h); if (celular) { await c('Emulation.setTouchEmulationEnabled', { enabled: true }); await c('Emulation.setUserAgentOverride', { userAgent: 'Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1' }); }
      const js = async e => { const r = await c('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error('erro na página: ' + (r.exceptionDetails.exception?.description || r.exceptionDetails.text)); return r.result.value; };
      return { js, tela,
        async vai(url) {
          let codigo = 0; const f = m => { if (m.sessionId === s && m.method === 'Network.responseReceived' && m.params.type === 'Document' && !codigo) codigo = m.params.response.status; if (m.sessionId === s && m.method === 'Page.loadEventFired') pronto(); };
          let pronto; const carga = new Promise(r => { pronto = r; }); ouve.add(f);
          try { const r = await c('Page.navigate', { url }); if (r.errorText) throw Object.assign(new Error('o site não abriu'), { fatal: true }); await Promise.race([carga, dorme(20000)]); } finally { ouve.delete(f); }
          if (codigo >= 400) throw new Error('o site respondeu com erro ' + codigo); await js('document.fonts?document.fonts.ready.then(()=>1):1'); },
        async foto(clip, transparente) { if (transparente) await c('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } }); const r = await c('Page.captureScreenshot', { format: 'webp', quality: 84, captureBeyondViewport: !!clip, clip }); return Buffer.from(r.data, 'base64'); },
        fecha: () => manda('Target.closeTarget', { targetId }) };
    },
    fecha() { try { ws.close(); } catch {} proc.kill(); }
  };
}
export { dorme };
