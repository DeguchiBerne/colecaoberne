// node berninho.teste.js
const fs = require('fs'), vm = require('vm'), assert = require('assert');
const comum = fs.readFileSync(__dirname + '/common.js', 'utf8');
const ctx = vm.createContext({});
vm.runInContext(comum.match(/const normalizar.*/)[0] + comum.match(/const FORMATOS_CAIXA[\s\S]*?const ambienteDe.*/)[0] + comum.match(/function numerosDe[\s\S]*?\n}/)[0] + fs.readFileSync(__dirname + '/berninho.js', 'utf8')
    + ';this.fatos = curiosidadesDoAcervo; this.falas = FALAS_BERNINHO;', ctx);

assert.strictEqual(ctx.fatos([]).length, 0);
const fatos = [...ctx.fatos([
    { titulo: 'Groo', formato: 'americano', adquirido: '1-24', 'estilo literário': 'Humor', custo: 999 },
    { titulo: 'Solaris', formato: 'Livro', adquirido: '', 'estilo literário': 'Ficção Científica' },
    { titulo: 'Só para adultos', formato: 'americano', adquirido: '1-50', 'estilo literário': 'Erótico' }
])];
assert.strictEqual(fatos[0], 'A coleção do Berne tem 2 gibis e coleções de quadrinhos e 1 livro.');
const locadora = [{ titulo: 'Tubarão', formato: 'VHS' }, { titulo: 'Tetris', formato: 'Game Boy' }, { titulo: 'Solaris', formato: 'livro' }];
assert.strictEqual(ctx.fatos(locadora, 'locadora')[0], 'A locadora do Berne tem 1 filme e 1 jogo.');
assert.strictEqual(ctx.fatos([{ titulo: 'A', formato: 'LP' }, { titulo: 'B', formato: 'CD' }, { titulo: 'C', formato: 'CD' }], 'discoteca')[0], 'A discoteca do Berne tem 1 LP e 2 CDs.');
assert.strictEqual(ctx.fatos(locadora, 'biblioteca')[0], 'A biblioteca do Berne tem 1 livro.');
assert.strictEqual(ctx.fatos(locadora, 'banca').length, 0);
assert.ok(fatos.some(f => f.includes('75 edições')));
assert.ok(fatos.some(f => f.startsWith('A maior coleção') && f.includes('Groo') && f.includes('24')), 'obra erótica não pode ser citada');
assert.ok(!fatos.some(f => /999|custo|R\$|adultos/i.test(f)), 'custo ou obra adulta vazou');
for (const falas of Object.values(ctx.falas)) assert.deepStrictEqual(Object.keys(falas), Object.keys(ctx.falas.biblioteca));
console.log('berninho: todos os testes passaram');
