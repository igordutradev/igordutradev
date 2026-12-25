// Um formulário aberto pelo dono vira um projeto na lista, no README e no site.
// Só escreve os arquivos no fim: se algo der errado no meio, nada muda.
import fs from 'node:fs'; import path from 'node:path';
import { campos, apelido, endereco, linhasDe, cores, letreiro, readme, html } from './lista.mjs';
import { abre, dorme } from './navegador.mjs';
const RAIZ = new URL('../../', import.meta.url).pathname, P = (...a) => path.join(RAIZ, ...a), aviso = [], fala = t => { aviso.push(t); console.log(t); };
const curto = (t, n) => t.replace(/\s+/g, ' ').trim().slice(0, n);

async function fotografa(url, imagem, querCor) {
  const nav = await abre();
  try {
    const f = {}; let info = {};
    const pc = await nav.aba(1400, 868);
    try {
      await pc.vai(url); await dorme(3500);
      info = await pc.js(`({cor:(document.querySelector('meta[name=theme-color]')||{}).content||'',desc:(document.querySelector('meta[name=description]')||{}).content||''})`);
      f['.webp'] = await pc.foto();
      // desce a página inteira para as partes que só aparecem com a rolagem
      await pc.js(`(async()=>{for(let y=0;y<Math.min(document.documentElement.scrollHeight,9000);y+=500){scrollTo(0,y);await new Promise(r=>setTimeout(r,180))}scrollTo(0,0);await new Promise(r=>setTimeout(r,900))})()`);
      const alto = Math.max(868, Math.min(9000, await pc.js('document.documentElement.scrollHeight')));
      f['-tudo.webp'] = await pc.foto({ x: 0, y: 0, width: 1400, height: alto, scale: 1000 / 1400 }); info.alt = Math.round(alto * 1000 / 1400);
      const cel = await nav.aba(390, 785, 560 / 390, true); await cel.vai(url); await dorme(3500); f['-cel.webp'] = await cel.foto();
    } catch (e) { if (!imagem || e.fatal) throw e; fala(`Não consegui fotografar o site (${e.message}). Usei a sua imagem.`); }
    if (imagem) {
      const t = await nav.aba(1400, 868); const mede = await t.js(`(async()=>{document.body.style.margin=0;const i=new Image();i.src=${JSON.stringify(imagem)};await i.decode();i.style.cssText='display:block;width:1400px;min-height:868px;object-fit:cover;object-position:top';document.body.appendChild(i);return i.offsetHeight})()`);
      f['.webp'] = await t.foto(); const a = Math.min(9000, mede); f['-tudo.webp'] = await t.foto({ x: 0, y: 0, width: 1400, height: a, scale: 1000 / 1400 }); info.alt = Math.round(a * 1000 / 1400);
      if (!f['-cel.webp']) { const c = await nav.aba(560, 1127); await c.js(`(async()=>{document.body.style.cssText='margin:0;background:#0d0d0d';const i=new Image();i.src=${JSON.stringify(imagem)};await i.decode();i.style.cssText='display:block;width:560px;height:1127px;object-fit:cover;object-position:top left';document.body.appendChild(i)})()`); f['-cel.webp'] = await c.foto(); }
    }
    if (querCor) info.viva = await corViva(nav, f['.webp']);
    return { f, info };
  } finally { nav.fecha(); }
}
// a cor forte que mais aparece na foto; sem nenhuma, devolve vazio
async function corViva(nav, foto) {
  const t = await nav.aba(200, 200);
  return t.js(`(async()=>{const i=new Image();i.src='data:image/webp;base64,${foto.toString('base64')}';await i.decode();const c=document.createElement('canvas');c.width=140;c.height=87;const x=c.getContext('2d');x.drawImage(i,0,0,140,87);const d=x.getImageData(0,0,140,87).data,m={};
  for(let k=0;k<d.length;k+=4){const r=d[k],g=d[k+1],b=d[k+2],a=Math.max(r,g,b),n=Math.min(r,g,b),s=a?(a-n)/a:0;if(s<.45||a<110)continue;const q=[r,g,b].map(v=>v>>5).join();const o=m[q]||(m[q]={n:0,r:0,g:0,b:0,s:0});o.n++;o.r+=r;o.g+=g;o.b+=b;o.s+=s}
  const v=Object.values(m).filter(o=>o.n>12).sort((p,q)=>q.s-p.s)[0];return v?'#'+[v.r,v.g,v.b].map(k=>Math.round(k/v.n).toString(16).padStart(2,'0')).join(''):''})()`);
}
function base(p) { const L = letreiro(p.linhas.join(' '), 740, 94, 40, /[ÁÀÂÃÉÊÍÓÔÕÚÜÑ]/.test(p.linhas.join('')) ? 60 : 46); return L; }
const cartaoSimples = p => { const cada = 440 / p.linhas.length, L = p.linhas.map(l => { const h = letreiro(l, 740, cada, 40, 0).h; return { l, h, ac: /[ÁÀÂÃÉÊÍÓÔÕÚÜÑ]/.test(l) ? h * .3 : 0, ce: /Ç/.test(l) ? h * .31 : 0 }; });
  let y = (720 - L.reduce((s, l) => s + l.ac + l.h + l.ce + 24, -24)) / 2, d = ''; for (const l of L) { y += l.ac; d += letreiro(l.l, 740, cada, 40, y).d; y += l.h + l.ce + 24; }
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 820 732" width="820" height="732" role="img" aria-label="${html(p.nome)}"><title>${html(p.nome)}</title><path fill="${p.cor}" d="M0 0h820v720H0z"/><path fill="${p.tinta}" d="${d}"/></svg>\n`; };
async function cartao(p, f) {
  const nav = await abre(); try {
    const t = await nav.aba(820, 732), L = base(p), u = b => 'data:image/webp;base64,' + b.toString('base64'), fonte = fs.readFileSync(P('projetos/ferramentas/archivo.woff2')).toString('base64');
    const doc = `<style>@font-face{font-family:A;src:url(data:font/woff2;base64,${fonte});font-weight:100 900;font-stretch:62% 125%}*{margin:0;box-sizing:border-box}body{width:820px;height:720px;position:relative;overflow:hidden;background:transparent}.q{position:absolute;left:0;top:0;width:820px;height:720px;background:${p.cor};overflow:hidden}p{position:absolute;left:40px;top:${Math.round(L.h + 62)}px;width:740px;font:600 29px/1.2 A;letter-spacing:-.01em;color:${p.tinta}}img{position:absolute;display:block}.t{left:40px;top:250px;width:640px;height:397px;border-radius:10px}.c{left:578px;top:276px;width:202px;height:394px;border:6px solid #0d0d0d;border-radius:28px;object-fit:cover;object-position:top}</style><div class="q"><svg width="820" height="720" style="position:absolute"><path fill="${p.tinta}" d="${L.d}"/></svg><p>${html(p.legenda)}</p><img class="t" src="${u(f['.webp'])}"><img class="c" src="${u(f['-cel.webp'])}"></div>`;
    await t.js(`(async()=>{document.documentElement.innerHTML='<body></body>';document.body.innerHTML=${JSON.stringify(doc)};await document.fonts.load('600 29px A');await Promise.all([...document.images].map(i=>i.decode()));const p=document.querySelector('p');let s=29;while(p.offsetHeight>40&&s>21){s--;p.style.fontSize=s+'px'}})()`);
    return await t.foto({ x: 0, y: 0, width: 820, height: 732, scale: 1 }, true);
  } finally { nav.fecha(); }
}
async function imagemDe(t) {
  const m = (t || '').match(/https:\/\/github\.com\/user-attachments\/assets\/[\w-]+/); if (!m) { if (t) fala('Não achei uma imagem no campo Imagem, então segui sem ela.'); return ''; }
  const r = await fetch(m[0]), tipo = (r.headers.get('content-type') || '').split(';')[0], b = Buffer.from(await r.arrayBuffer());
  if (!r.ok || !/^image\/(png|jpeg|webp)$/.test(tipo) || b.length > 12e6) { fala('A imagem enviada não abriu, então segui sem ela.'); return ''; }
  return `data:${tipo};base64,${b.toString('base64')}`;
}

async function principal() {
  const ev = JSON.parse(fs.readFileSync(process.env.GITHUB_EVENT_PATH, 'utf8')), c = campos(ev.issue && ev.issue.body), nome = curto(c.nome || '', 60);
  if (!nome) throw new Error('Faltou o nome do projeto.');
  const id = apelido(nome); if (!id) throw new Error('O nome precisa ter letras ou números.');
  const lista = JSON.parse(fs.readFileSync(P('projetos/lista.json'), 'utf8')), velho = lista.projetos.find(p => p.id === id), outro = lista.outros.find(o => apelido(o.nome) === id), novos = {}, somem = [];
  if (c.acao === 'Tirar') {
    if (!velho && !outro) throw new Error(`Não achei "${nome}" na lista.`);
    if (velho && lista.projetos.length === 1) throw new Error('Este é o único projeto da lista, então deixei como está.');
    lista.projetos = lista.projetos.filter(p => p !== velho); lista.outros = lista.outros.filter(o => o !== outro); fala(`**${nome}** saiu do site e do perfil.`);
  } else {
    const url = endereco(c.endereco || ''), frase = curto(c.frase || '', 90), linhas = (c.texto || '').split('\n').map(l => l.trim()).filter(Boolean);
    const itens = linhas.filter(l => /^[-*•]\s*/.test(l)).map(l => curto(l.replace(/^[-*•]\s*/, ''), 160)).filter(Boolean).slice(0, 6); let texto = curto(linhas.filter(l => !/^[-*•]\s*/.test(l)).join(' '), 400);
    if (!url && !velho) {
      const o = { nome, texto: texto || frase || (outro && outro.texto) || '', privado: outro ? outro.privado : true }; if (outro) Object.assign(outro, o); else lista.outros.unshift(o);
      fala(`**${nome}** entrou em Outros trabalhos, porque o formulário veio sem endereço.`); if (!o.texto) fala('Ficou só o nome, porque veio sem descrição.');
    } else {
      const u = url || velho.url; let corDada = (c.cor || '').trim().toLowerCase(); if (corDada && corDada[0] !== '#') corDada = '#' + corDada; if (corDada && !/^#[0-9a-f]{6}$/.test(corDada)) { fala('A cor não está no formato #1f7a4d, então escolhi uma do site.'); corDada = ''; }
      let r = null; const img = await imagemDe(c.imagem); try { r = await fotografa(u, img, !corDada); } catch (e) { if (e.fatal) throw new Error('O endereço não abriu. Confira se está certo e se o site já está no ar.'); fala(`Não consegui fotografar o site (${e.message}). ` + (velho && velho.fotos !== false ? 'Fiquei com as fotos que já existiam.' : 'O cartão ficou só com o nome e a cor.')); }
      const t = r && r.info.cor && /^#[0-9a-f]{6}$/i.test(r.info.cor.trim()) ? r.info.cor.trim().toLowerCase() : '', cinza = h => { const v = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return Math.max(...v) - Math.min(...v) < 40; };
      const cor = corDada || (velho && velho.cor) || (r && r.info.viva) || (t && !cinza(t) ? t : '') || '#e8b65c';
      if (!texto && !(velho && velho.texto) && r && r.info.desc) { texto = curto(r.info.desc, 300); fala('O texto da página é a descrição que o próprio site publica.'); }
      const p = { id, nome, linhas: linhasDe(nome), ...(velho && !corDada ? { cor: velho.cor, tinta: velho.tinta, bt: velho.bt, btt: velho.btt } : cores(cor)), alt: r ? r.info.alt : 0, legenda: frase || (velho && velho.legenda) || '', texto: texto || (velho && velho.texto) || '', itens: itens.length ? itens : (velho && velho.itens) || [], url: u, rot: 'Abrir ' + (new URL(u).hostname.replace(/^www\./, '').length < 26 ? new URL(u).hostname.replace(/^www\./, '') : 'o site'), fotos: !!r, versao: Date.now().toString(36) };
      if (r) { for (const [k, b] of Object.entries(r.f)) novos[`projetos/img/${id}${k}`] = b; try { novos[`projetos/img/${id}-cartao.webp`] = await cartao(p, r.f); p.cartao = `projetos/img/${id}-cartao.webp`; } catch (e) { fala(`O cartão do perfil ficou só com o nome (${e.message}).`); } }
      if (!r && velho && velho.fotos !== false) { Object.assign(p, { fotos: true, alt: velho.alt, cartao: velho.cartao }); if (velho.versao) p.versao = velho.versao; else delete p.versao; }
      if (!p.cartao) { novos[`projetos/img/${id}-cartao.svg`] = cartaoSimples(p); p.cartao = `projetos/img/${id}-cartao.svg`; }
      if (velho) lista.projetos[lista.projetos.indexOf(velho)] = p; else lista.projetos.unshift(p); lista.outros = lista.outros.filter(o => o !== outro);
      fala(`**${nome}** está no [portfólio](https://igordutradev.github.io/#${id}) e no [perfil](https://github.com/${process.env.GITHUB_REPOSITORY_OWNER || 'igordutradev'}). Pode levar uns cinco minutos para aparecer no site.`);
      if (!p.legenda) fala('O cartão ficou sem frase, porque o formulário veio sem ela.'); if (!p.texto) fala('A página do projeto ficou sem texto, porque nem o formulário nem o site trazem um.');
    }
  }
  const md = readme(fs.readFileSync(P('README.md'), 'utf8'), lista), js = JSON.stringify(lista, null, 2) + '\n'; JSON.parse(js);
  for (const [k, b] of Object.entries(novos)) { if (!b || b.length < 200) throw new Error('uma imagem saiu vazia'); }
  fs.mkdirSync(P('projetos/img'), { recursive: true }); for (const [k, b] of Object.entries(novos)) fs.writeFileSync(P(k), b);
  const usados = new Set(lista.projetos.map(p => p.id)); for (const a of fs.readdirSync(P('projetos/img'))) { const i = a.replace(/(-tudo|-cel|-cartao)?\.(webp|svg)$/, ''); if (/\.(webp|svg)$/.test(a) && !usados.has(i)) fs.unlinkSync(P('projetos/img', a)); }
  fs.writeFileSync(P('projetos/lista.json'), js); fs.writeFileSync(P('README.md'), md);
}
principal().catch(e => { fala('Não deu certo: ' + e.message); process.exitCode = 1; }).finally(() => { fs.writeFileSync(P('resposta.md'), aviso.join('\n\n') + '\n'); });
