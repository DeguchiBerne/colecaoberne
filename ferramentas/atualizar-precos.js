// Busca na LigaPokemon e na LigaMagic os preços pedidos no painel e grava na planilha: node ferramentas/atualizar-precos.js
// Os sites pedem 6 minutos entre as consultas (Crawl-delay no robots.txt). Pode fechar no meio: a fila fica no servidor e continua na próxima vez.
const fs = require('fs'), path = require('path'), os = require('os');
const LIGAS = { pk: ['LigaPokemon', 'https://www.ligapokemon.com.br'], mg: ['LigaMagic', 'https://www.ligamagic.com.br'] };
const INTERVALO = 362e3, ULTIMAS = path.join(os.tmpdir(), 'colecao-berne-liga.json');

// A página traz a lista em "var cardsjson = [...]": acha o fim contando colchetes fora dos textos
function lerCartas(html) {
    const marca = 'var cardsjson = ', inicio = html.indexOf(marca) + marca.length;
    if (inicio < marca.length) return null;
    for (let i = inicio, abertos = 0, texto = false; i < html.length; i++) {
        const c = html[i];
        if (texto) { if (c === '\\') i++; else if (c === '"') texto = false; }
        else if (c === '"') texto = true;
        else if (c === '[') abertos++;
        else if (c === ']' && !--abertos) return JSON.parse(html.slice(inicio, i + 1));
    }
    return null;
}

// { número sem zeros à esquerda: menor preço em reais }
const emPrecos = cartas => Object.fromEntries(cartas.map(c => [String(c.sN).replace(/^0+/, ''), Number(c.p1a) || 0]));

async function buscar(edicao) {
    const [site, id, sigla] = edicao.split('/');
    const r = await fetch(`${LIGAS[site][1]}/?view=cards/search&card=${encodeURIComponent(`edid=${id} ed=${sigla}`)}`, { headers: { 'User-Agent': 'card-price-check/1.0' } });
    const cartas = r.ok ? lerCartas(await r.text()) : null;
    if (!cartas?.length) throw new Error(`${LIGAS[site][0]} não respondeu à consulta (${r.status}).`);
    return emPrecos(cartas);
}

// Os dois sites andam em paralelo. Se um recusar, para nele: o que falta continua na fila.
async function atualizar({ fila, consultar, gravar, esperar, avisar }) {
    let feitas = 0;
    const falhas = [];
    await Promise.all(Object.keys(LIGAS).map(async site => {
        for (const edicao of fila.filter(e => e.startsWith(site + '/'))) {
            try {
                await esperar(site);
                const resposta = await gravar(edicao, await consultar(edicao));
                avisar(`${++feitas} de ${fila.length} · ${edicao}: ${resposta.gravadas} cartas`);
            } catch (e) {
                falhas.push(e.message);
                return;
            }
        }
    }));
    return { feitas, falhas };
}

function pedirSenha() {
    return new Promise(resolve => {
        process.stdout.write('Senha do painel: ');
        const { stdin } = process;
        let senha = '';
        stdin.setRawMode(true).setEncoding('utf8').resume();
        stdin.on('data', function ler(texto) {
            for (const c of texto) {
                if (c === '\u0003') process.exit();
                if (c === '\r' || c === '\n') {
                    stdin.off('data', ler).setRawMode(false).pause();
                    console.log();
                    return resolve(senha.trim());
                }
                if (c === '\b' || c === '\u007f') { if (senha) { senha = senha.slice(0, -1); process.stdout.write('\b \b'); } }
                else { senha += c; process.stdout.write('*'); }
            }
        });
    });
}

async function principal() {
    const API = /API_URL = '([^']+)'/.exec(fs.readFileSync(path.join(__dirname, '../common.js'), 'utf8'))[1];
    const { fila } = await (await fetch(API + '?precos=1')).json();
    if (!Array.isArray(fila)) throw new Error('O servidor ainda não tem a fila de preços.');
    if (!fila.length) return console.log('Nenhum pedido esperando. No painel, abra "Cartas" e clique em "Atualizar preços".');

    const maior = Math.max(...Object.keys(LIGAS).map(s => fila.filter(e => e.startsWith(s + '/')).length));
    console.log(`${fila.length} ${fila.length === 1 ? 'edição pedida' : 'edições pedidas'}. Leva cerca de ${maior * 6} minutos, com o computador ligado.`);
    const senha = await pedirSenha();
    const postar = async dados => {
        const r = await (await fetch(API, { method: 'POST', body: JSON.stringify({ ...dados, senha }) })).json();
        if (!r.sucesso) throw new Error(r.mensagem || r.erro || 'O servidor recusou.');
        return r;
    };
    await postar({ acao: 'listarLixeira' }); // só confere a senha antes de começar

    let ultimas = {};
    try { ultimas = JSON.parse(fs.readFileSync(ULTIMAS, 'utf8')); } catch (e) { /* primeira vez */ }
    const { feitas, falhas } = await atualizar({
        fila, consultar: buscar, avisar: texto => console.log(new Date().toTimeString().slice(0, 5), texto),
        gravar: (edicao, precos) => postar({ acao: 'gravarPrecos', edicao, precos }),
        async esperar(site) {
            await new Promise(r => setTimeout(r, Math.max(0, (ultimas[site] || 0) + INTERVALO - Date.now())));
            ultimas[site] = Date.now();
            fs.writeFileSync(ULTIMAS, JSON.stringify(ultimas));
        }
    });
    falhas.forEach(f => console.log('Parou: ' + f));
    console.log(falhas.length ? `${feitas} de ${fila.length} atualizadas. O resto continua na fila: abra de novo mais tarde.` : 'Pronto: todos os preços pedidos estão na planilha.');
}

module.exports = { lerCartas, emPrecos, atualizar };
if (require.main === module) principal().catch(e => { console.error('Erro: ' + e.message); process.exitCode = 1; });
