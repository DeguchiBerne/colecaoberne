// node fichario.teste.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(__dirname + '/common.js', 'utf8').match(/const normalizar.*/)[0] + fs.readFileSync(__dirname + '/fichario.js', 'utf8')
    + ';this.f = { lerCartas, contarCartas, porColecao, emFolhas, folhasEmOrdem, cartaPequena, cartaNitida, curiosidadesDasCartas, naFaixa, listarEnergias, atendeAoLink, cotarLorcana, valorDasCopias };', ctx);
const { f } = ctx, igual = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);

assert.strictEqual(f.lerCartas([{ TITULO: 'Batman' }]), null, 'servidor antigo devolve obras');
assert.strictEqual(f.lerCartas({ erro: 'x' }), null);

// Colunas fora de ordem, quantidade vazia e endereço que não é https
const cartas = f.lerCartas([['NOME', 'JOGO', 'COLEÇÃO', 'NUMERO', 'QUANTIDADE', 'IMAGEM'],
    ['Weedle', 'Pokémon', 'Caos', 1, 5, 'https://a/high.webp'], ['Kakuna', 'Pokémon', 'Caos', 2, '', 'javascript:alert(1)'],
    ...Array.from({ length: 10 }, (_, i) => ['Carta ' + i, 'Magic', 'Mirage', i, 1, '']), ['', '', '', '', '', '']]);
assert.strictEqual(cartas.length, 12);
igual(cartas[0], { id: 0, linha: 2, jogo: 'Pokémon', colecao: 'Caos', numero: '1', nome: 'Weedle', quantidade: 5, foil: 0, valor: 0, energia: '', imagem: 'https://a/high.webp' });
assert.strictEqual(cartas[1].imagem, '');
igual(f.lerCartas([['JOGO', 'NOME', 'VALOR'], ['Magic', 'A', 1.5], ['Magic', 'B', ''], ['Magic', 'C', '#N/A']]).map(c => c.valor), [1.5, 0, 0]);
// FOIL: quantas das cópias são foil; nunca mais que a quantidade
igual(f.lerCartas([['JOGO', 'NOME', 'QUANTIDADE', 'FOIL'], ['Magic', 'A', 3, 1], ['Magic', 'B', 1, 5], ['Magic', 'C', 0, 1], ['Magic', 'D', 2, ''], ['Magic', 'E', 2, -1]]).map(c => c.foil), [1, 1, 0, 0, 0]);
igual([0, 0.99, 1, 9.99, 10, 200, 3095].map(v => ['', '0-1', '1-10', '200-'].map(x => +f.naFaixa(v, x)).join('')), ['1000', '1100', '1010', '1010', '1000', '1001', '1001']);
igual(f.contarCartas(cartas.slice(0, 2)), { distintas: 1, copias: 5, total: 2, temFaltantes: true });
const folhas = lista => f.emFolhas(lista).map(p => [p.colecoes.join('+'), p.cartas.length]);
igual(folhas(cartas), [['Caos', 2], ['Mirage', 9], ['Mirage', 1]]);
igual(folhas([cartas[0], { ...cartas[1], colecao: 'Outra' }]), [['Caos', 1], ['Outra', 1]]);
igual(folhas([cartas[2], { ...cartas[3], colecao: 'Exodus' }]), [['Mirage+Exodus', 2]]);

// Ordem por energia e valor: coleções se misturam, empate mantém a ordem da aba, vazio no fim
const soltas = [['A', '', 0], ['B', 'Raio', 2], ['C', 'Água', 30], ['D', 'Raio', 5], ['E', 'Água', 2]].map(([nome, energia, valor], i) => ({ nome, energia, valor, jogo: 'Pokémon', colecao: 'c' + i }));
const ordem = o => f.folhasEmOrdem(soltas, o).map(p => p.cartas.map(c => c.nome).join(''));
igual(ordem('energia'), ['CEBDA']);
igual(ordem('valor'), ['CDBEA']);
igual(ordem(''), ['A', 'B', 'C', 'D', 'E']);
igual(f.folhasEmOrdem(soltas, 'energia')[0].colecoes, ['Água', 'Raio', 'Sem energia']);
assert.ok(/^R\$\s30,00 até sem cotação$/.test(f.folhasEmOrdem(soltas, 'valor')[0].colecoes[0]));
igual(f.folhasEmOrdem(cartas, 'valor').map(p => p.cartas.length), [9, 3]);

assert.strictEqual(f.cartaPequena('https://a/M1S_1_R_JP_LG.png'), 'https://a/M1S_1_R_JP_SM.png');
assert.strictEqual(f.cartaPequena('https://cards.scryfall.io/normal/front/a.jpg'), 'https://cards.scryfall.io/small/front/a.jpg');
assert.strictEqual(f.cartaPequena('https://cards.lorcast.io/card/digital/normal/crd_1.avif?17'), 'https://cards.lorcast.io/card/digital/small/crd_1.avif?17');
// Telas de celular: a normal para Magic (em WEBP) e Lorcana; a de Pokémon continua a mesma
igual(['https://cards.scryfall.io/normal/front/a.jpg', 'https://cards.lorcast.io/card/digital/normal/crd_1.avif?17', 'https://a/high.webp', 'https://a/M1S_1_R_JP_LG.png'].map(f.cartaNitida),
    ['https://cards.scryfall.io/grid/front/a.webp', 'https://cards.lorcast.io/card/digital/normal/crd_1.avif?17', 'https://a/low.webp', 'https://a/M1S_1_R_JP_SM.png']);

// Cada sala chama a coluna ENERGIA pelo nome do jogo dela
const filtro = jogo => { const campo = {}; f.listarEnergias(campo, [], '', jogo); return campo.innerHTML; };
igual(['', 'Pokémon', 'Magic', 'Lorcana'].map(j => filtro(j).match(/>(.*?)</)[1]), ['Todas as energias e cores', 'Todas as energias', 'Todas as cores', 'Todas as tintas']);

// Lista guardada mais velha que o link (sem a sala, a coleção ou a carta pedidas): espera a do servidor
assert.ok(f.atendeAoLink(cartas, '', '', null) && f.atendeAoLink(cartas, 'Magic', 'Mirage', '12'));
assert.ok(!f.atendeAoLink(cartas, 'Lorcana', '', null) && !f.atendeAoLink(cartas, 'Magic', 'Exodus', null) && !f.atendeAoLink(cartas, '', '', '13'));

igual(f.curiosidadesDasCartas([]), []);
const fatos = [...f.curiosidadesDasCartas(cartas)];
assert.strictEqual(fatos[0], 'O fichário do Berne tem 15 cartas: 5 de Pokémon e 10 de Magic.');
assert.ok(f.curiosidadesDasCartas([...cartas, { ...cartas[0], jogo: 'Lorcana', quantidade: 2 }])[0].endsWith(': 5 de Pokémon, 10 de Magic e 2 de Lorcana.'));
assert.ok(fatos[1].includes('"Weedle", com 5') && fatos[2].includes('"Caos": 1 de 2'));

// Preços de Lorcana: em reais, sem mexer no VALOR da planilha; consulta uma vez por dia e aguenta a falha
(async () => {
    const guardados = {}, id = n => `https://cards.lorcast.io/card/digital/normal/crd_${n}.avif?1`;
    let consultas = 0, noAr = true;
    const respostas = {
        sets: { results: [{ id: 's8', name: 'Jafar' }, { id: 's9', name: 'Outra' }] },
        's8/cards': [{ id: 'crd_a1', prices: { usd: '0.07', usd_foil: '9' } }, { id: 'crd_b2', prices: { usd_foil: '100' } }, { id: 'crd_c3', prices: {} }, { id: 'crd_d4', prices: { usd: '0.2' } }],
        'latest?base=USD&symbols=BRL': { rates: { BRL: 5 } }
    };
    Object.assign(ctx, {
        AbortSignal, console: { warn() {} }, localStorage: { getItem: k => guardados[k] ?? null, setItem: (k, v) => { guardados[k] = v; } },
        fetch: async url => { consultas++; return { ok: noAr, json: async () => respostas[Object.keys(respostas).find(fim => url.endsWith(fim))] }; }
    });
    const cotar = async () => {
        const lista = f.lerCartas([['JOGO', 'COLECAO', 'NOME', 'IMAGEM', 'VALOR'], ...['a1', 'b2', 'c3'].map(n => ['Lorcana', 'Jafar', n, id(n), '']), ['Lorcana', 'Jafar', 'manual', id('a1'), 30], ['Magic', 'Mirage', 'x', '', '']]);
        await f.cotarLorcana(lista);
        return lista.map(c => c.valor);
    };
    igual(await cotar(), [0.35, 500, 0, 30, 0]);
    await cotar();
    assert.strictEqual(consultas, 3, 'no mesmo dia não consulta de novo');
    noAr = false;
    guardados.precosLorcana = guardados.precosLorcana.replace(/"quando":\d+/, '"quando":0');
    igual(await cotar(), [0.35, 500, 0, 30, 0]); // fora do ar: vale a última consulta
    delete guardados.precosLorcana;
    igual(await cotar(), [0, 0, 0, 30, 0]);

    // Cópias foil: [preço da cópia mais cara (vale na ordem e no filtro), preço da normal quando há dos dois tipos, valor de todas as cópias]
    const comFoil = async () => {
        const lista = f.lerCartas([['JOGO', 'COLECAO', 'NOME', 'IMAGEM', 'QUANTIDADE', 'FOIL'],
            ...[['a1', 3, 1], ['a1', 1, 1], ['a1', 2, 0], ['a1', 0, 0], ['d4', 2, 1]].map(([n, copias, foil]) => ['Lorcana', 'Jafar', n, id(n), copias, foil])]);
        await f.cotarLorcana(lista);
        return lista.map(c => [c.valor, c.valorNormal, f.valorDasCopias(c)]);
    };
    noAr = true;
    igual(await comFoil(), [[45, 0.35, 45.7], [45, 0, 45], [0.35, 0, 0.7], [0.35, 0, 0], [1, 0, 2]]); // d4 não tem cotação da foil: vale a normal
    // Guardado de hoje, mas de antes da coluna FOIL: busca de novo; fora do ar, vale o que tem
    const antigo = JSON.stringify({ quando: Date.now(), colecoes: ['Jafar'], precos: { crd_a1: 0.25 } });
    guardados.precosLorcana = antigo;
    igual((await comFoil())[1], [45, 0, 45]);
    guardados.precosLorcana = antigo;
    noAr = false;
    igual((await comFoil()).slice(0, 2), [[0.25, 0, 0.75], [0.25, 0, 0.25]]);
    // Fora da Lorcana o preço é um só, o do VALOR
    igual(f.lerCartas([['JOGO', 'NOME', 'QUANTIDADE', 'FOIL', 'VALOR'], ['Magic', 'A', 3, 1, 2]]).map(f.valorDasCopias), [6]);
    console.log('fichario: todos os testes passaram');
})().catch(e => { console.error(e); process.exitCode = 1; });
