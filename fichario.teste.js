// node fichario.teste.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(__dirname + '/common.js', 'utf8').match(/const normalizar.*/)[0] + fs.readFileSync(__dirname + '/fichario.js', 'utf8')
    + ';this.f = { lerCartas, contarCartas, porColecao, emFolhas, cartaPequena, curiosidadesDasCartas };', ctx);
const { f } = ctx, igual = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);

assert.strictEqual(f.lerCartas([{ TITULO: 'Batman' }]), null, 'servidor antigo devolve obras');
assert.strictEqual(f.lerCartas({ erro: 'x' }), null);

// Colunas fora de ordem, quantidade vazia e endereço que não é https
const cartas = f.lerCartas([['NOME', 'JOGO', 'COLEÇÃO', 'NUMERO', 'QUANTIDADE', 'IMAGEM'],
    ['Weedle', 'Pokémon', 'Caos', 1, 5, 'https://a/high.webp'], ['Kakuna', 'Pokémon', 'Caos', 2, '', 'javascript:alert(1)'],
    ...Array.from({ length: 10 }, (_, i) => ['Carta ' + i, 'Magic', 'Mirage', i, 1, '']), ['', '', '', '', '', '']]);
assert.strictEqual(cartas.length, 12);
igual(cartas[0], { id: 0, linha: 2, jogo: 'Pokémon', colecao: 'Caos', numero: '1', nome: 'Weedle', quantidade: 5, valor: 0, imagem: 'https://a/high.webp' });
assert.strictEqual(cartas[1].imagem, '');
igual(f.lerCartas([['JOGO', 'NOME', 'VALOR'], ['Magic', 'A', 1.5], ['Magic', 'B', ''], ['Magic', 'C', '#N/A']]).map(c => c.valor), [1.5, 0, 0]);
igual(f.contarCartas(cartas.slice(0, 2)), { distintas: 1, copias: 5, total: 2, temFaltantes: true });
const folhas = lista => f.emFolhas(lista).map(p => [p.colecoes.join('+'), p.cartas.length]);
igual(folhas(cartas), [['Caos', 2], ['Mirage', 9], ['Mirage', 1]]);
igual(folhas([cartas[0], { ...cartas[1], colecao: 'Outra' }]), [['Caos', 1], ['Outra', 1]]);
igual(folhas([cartas[2], { ...cartas[3], colecao: 'Exodus' }]), [['Mirage+Exodus', 2]]);

assert.strictEqual(f.cartaPequena('https://a/M1S_1_R_JP_LG.png'), 'https://a/M1S_1_R_JP_SM.png');
assert.strictEqual(f.cartaPequena('https://cards.scryfall.io/normal/front/a.jpg'), 'https://cards.scryfall.io/small/front/a.jpg');

igual(f.curiosidadesDasCartas([]), []);
const fatos = [...f.curiosidadesDasCartas(cartas)];
assert.strictEqual(fatos[0], 'O fichário do Berne tem 15 cartas: 5 de Pokémon e 10 de Magic.');
assert.ok(fatos[1].includes('"Weedle", com 5') && fatos[2].includes('"Caos": 1 de 2'));
console.log('fichario: todos os testes passaram');
