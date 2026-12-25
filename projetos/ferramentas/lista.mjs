// Lê o formulário, mantém a lista e escreve o README. Sem rede e sem navegador.
import fs from 'node:fs';
globalThis.window = {}; new Function(fs.readFileSync(new URL('./glifos.js', import.meta.url), 'utf8'))();
export const G = window.GLIFOS;
const CAP = 686, VAO = 26, ESP = 150;

export function campos(corpo) {
  const o = {}, nomes = { 'O que fazer': 'acao', 'Nome do projeto': 'nome', 'Endereço': 'endereco', 'Frase curta': 'frase', 'Texto da página': 'texto', 'Cor': 'cor', 'Imagem': 'imagem' };
  for (const b of ('\n' + String(corpo || '').replace(/\r/g, '')).split(/\n### /).slice(1)) {
    const i = b.indexOf('\n'), k = nomes[b.slice(0, i < 0 ? undefined : i).trim()], v = i < 0 ? '' : b.slice(i).trim();
    if (k && !(k in o)) o[k] = v === '_No response_' ? '' : v;
  }
  return o;
}
export const apelido = n => n.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 48);
export function endereco(t) {
  t = t.trim(); if (!t || t === 'https://') return '';
  if (!/^[a-z]+:/i.test(t)) t = 'https://' + t;
  let u; try { u = new URL(t); } catch { throw new Error('O endereço não parece certo: confira e tente de novo.'); }
  if (!/^https?:$/.test(u.protocol) || u.username || u.password || u.port || !/\.[a-z]{2,}$/i.test(u.hostname) || /\.(local|internal|localhost)$/i.test(u.hostname) || /["'<>\\\s]/.test(u.href)) throw new Error('Só aceito o endereço público de um site, começando com https.');
  return u.href.replace(/\/$/, '');
}
export function linhasDe(nome) {
  const t = nome.toUpperCase().split('').map(c => c === ' ' || G[c] ? c : (G[c.normalize('NFD')[0]] ? c.normalize('NFD')[0] : ' ')).join('').replace(/\s+/g, ' ').trim();
  if (!t) throw new Error('O nome precisa ter letras ou números.');
  const p = t.split(' '); if (p.length === 1 || t.length <= 11) return [t];
  // divide em até três linhas, o mais parelhas possível
  let melhor = null; const n = t.length > 24 ? 3 : 2;
  (function anda(i, L) { if (i === p.length) { if (L.length <= n) { const m = Math.max(...L.map(x => x.length)); if (!melhor || m < melhor.m) melhor = { m, L }; } return; }
    for (let j = i + 1; j <= p.length; j++) if (L.length < n) anda(j, [...L, p.slice(i, j).join(' ')]); })(0, []);
  return melhor.L;
}
const lum = h => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255).map(v => v <= .03928 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4); return .2126 * r + .7152 * g + .0722 * b; };
export function cores(cor) {
  const L = lum(cor), branco = 1.05 / (L + .05), preto = (L + .05) / (lum('#0d0d0d') + .05), claro = branco >= 4.5 || branco > preto;
  return { cor, tinta: claro ? '#ffffff' : '#0d0d0d', bt: claro ? '#ffffff' : '#0d0d0d', btt: claro ? '#0d0d0d' : '#ffffff' };
}
// contorno do nome para o cartão do README, fechando sempre na largura
export function letreiro(linha, W, hmax, x0, y0) {
  const larg = (c, u) => c === ' ' ? ESP : (G[c][1] - G[c][0]) * (1 - u) + (G[c][3] - G[c][2]) * u, cs = [...linha], f = VAO * (cs.length - 1);
  const total = us => cs.reduce((s, c, i) => s + larg(c, us[i]), 0) + f, meio = total(cs.map(() => .3)), h = Math.min(hmax, CAP * W / meio), e = h / CAP, alvo = W / e;
  const onda = cs.map((_, i) => .7 * Math.exp(-(((i - cs.length * .55) / 2.2) ** 2))); let a = -1.5, b = 1.5;
  for (let i = 0; i < 40; i++) { const m = (a + b) / 2; total(onda.map(o => Math.min(1, Math.max(0, o + m)))) < alvo ? a = m : b = m; }
  const us = onda.map(o => Math.min(1, Math.max(0, o + a))); let x = 0, d = '';
  cs.forEach((c, i) => { const u = us[i]; if (c !== ' ') { const g = G[c], mn = g[0] * (1 - u) + g[2] * u;
    for (const k of g[4]) { if (k[0] === 3) { d += 'Z'; continue; } const q = []; for (let j = 1; j < k.length; j += 2) q.push(k[j] * (1 - u) + k[j + 1] * u);
      d += 'MLQ'[k[0]]; for (let j = 0; j < q.length; j += 2) d += `${j ? ' ' : ''}${(x0 + (x + q[j] - mn) * e).toFixed(1)} ${(y0 + h - q[j + 1] * e).toFixed(1)}`; } }
    x += larg(c, u) + VAO; });
  return { d, h };
}
const html = t => String(t).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export { html };
const texto = t => html(t).replace(/([\\`*_\[\]#|~!])/g, '\\$1').replace(/@/g, '&#64;').replace(/\s+/g, ' ');
export function readme(md, l) {
  const troca = (m, nome, corpo) => { const a = `<!-- ${nome} -->`, b = `<!-- /${nome} -->`, i = m.indexOf(a), j = m.indexOf(b); if (i < 0 || j < i) throw new Error(`Faltou a marca ${a} no README.`); return m.slice(0, i + a.length) + '\n' + corpo + '\n' + m.slice(j); };
  md = troca(md, 'projetos', l.projetos.map(p => `<a href="${html(p.url)}"><img src="${html(p.cartao)}" alt="${html(p.nome)}${p.legenda ? ': ' + html(p.legenda[0].toLowerCase() + p.legenda.slice(1)) : ''}" width="410"></a>`).join('\n'));
  return troca(md, 'outros', l.outros.map(o => `**${texto(o.nome)}**${o.privado ? ' (privado)' : ''}${o.texto ? '<br>' + texto(o.texto) : ''}`).join('\n\n'));
}
