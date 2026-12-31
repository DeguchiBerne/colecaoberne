// node salas.teste.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const ctx = vm.createContext({});
const comum = fs.readFileSync(__dirname + '/common.js', 'utf8');
vm.runInContext(comum.match(/const normalizar.*/)[0] + comum.match(/const FORMATOS_CAIXA[\s\S]*?const ambienteDe.*/)[0] + fs.readFileSync(__dirname + '/salas.js', 'utf8') + ';this.salas = SALAS; this.contem = salaContem; this.ambienteDe = ambienteDe; this.alturaGameBoy = alturaGameBoy; this.larguraDoLP = larguraDoLP;', ctx);
// só as salas do ambiente da obra, como na estante
const em = item => ctx.salas.filter(s => (s.ambiente || 'banca') === ctx.ambienteDe(item.formato) && ctx.contem(s, item)).map(s => s.id).sort().join();

assert.strictEqual(em({ titulo: 'Batman vs Aliens' }), 'batman,encontros,monstros');
assert.strictEqual(em({ titulo: 'Turma da Mônica Laços' }), 'monica');
assert.strictEqual(em({ titulo: 'Super-homem 2ª série' }), 'superman');
assert.strictEqual(em({ titulo: 'Solaris', formato: 'Livro', 'estilo literário': 'Terror' }), 'setor-terror');
assert.strictEqual(em({ titulo: 'Cosmos', formato: 'livro', 'estilo literário': 'Não-Ficção' }), 'setor-nao-ficcao');
assert.strictEqual(em({ titulo: 'George', formato: 'livro', 'estilo literário': 'Infantil / Ficção Científica' }), 'setor-ficcao-cientifica,setor-infantil');
assert.strictEqual(em({ titulo: 'A Hora do Pesadelo', formato: 'VHS', 'estilo literário': 'Terror' }), 'vhs');
assert.strictEqual(em({ titulo: 'Super Mario World', formato: 'SNES', 'estilo literário': 'Aventura' }), 'super-nintendo');
assert.strictEqual(em({ titulo: 'Tetris', formato: 'Game Boy' }), 'game-boy');
const ambientes = { Livro: 'biblioteca', americano: 'banca', formatinho: 'banca', '': 'banca', VHS: 'locadora', 'DVD duplo': 'locadora', 'Blu-ray': 'locadora', bluray: 'locadora', SNES: 'locadora', 'Super Nintendo': 'locadora', Gameboy: 'locadora', 'Game Boy Color': 'locadora', LP: 'discoteca', 'LP duplo': 'discoteca', Vinil: 'discoteca', CD: 'discoteca', 'CD + DVD': 'discoteca', cdz: 'banca' };
for (const [formato, onde] of Object.entries(ambientes)) assert.strictEqual(ctx.ambienteDe(formato), onde, formato);
assert.strictEqual(em({ titulo: 'Gremlins', formato: 'DVD' }), 'dvd');
assert.strictEqual(em({ titulo: 'Kraftwerk - Autobahn', formato: 'LP' }), 'lps');
assert.strictEqual(em({ titulo: 'Kraftwerk - Autobahn', formato: 'CD duplo' }), 'cds');
assert.strictEqual(em({ titulo: 'Coraline', formato: 'Blu-ray' }), 'blu-ray');
assert.deepStrictEqual([1, 0.98, 0.86, 0.79].map(ctx.alturaGameBoy), [125, 125, 105, 121]); // americanas, Kirby e Kirby 2 japoneses
assert.deepStrictEqual([311, 526, 588, 676].map(ctx.larguraDoLP), [128, 119, 128, 123]); // celular em pé: 2 por fileira, como antes; deitado: 4, 4 e 5
const real = vm.runInContext(comum.match(/const ehFotoReal.*/)[0] + 'ehFotoReal', vm.createContext({}));
assert.deepStrictEqual(['https://lh3.googleusercontent.com/x', 'https://colecaoberne.vercel.app/capas/real-tintin-et-la-mer.jpg', 'https://colecaoberne.vercel.app/capas/filme-gremlins.jpg'].map(real), [true, true, false]);
assert.strictEqual(em({ titulo: 'Creepshow', 'estilo literário': 'Terror / Humor' }), 'terror');
assert.strictEqual(em({ titulo: 'Army of Darkness 1' }), '');
assert.strictEqual(em({ titulo: 'Ex Machina 3 - Fato vs Ficção' }), '');
assert.strictEqual(em({ titulo: 300 }), '');
assert.strictEqual(new Set(ctx.salas.map(s => s.id)).size, ctx.salas.length, 'id de sala repetido');
console.log('salas: todos os testes passaram');
