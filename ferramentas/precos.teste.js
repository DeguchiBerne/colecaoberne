// node ferramentas/precos.teste.js
const assert = require('assert'), { lerCartas, emPrecos, atualizar } = require('./atualizar-precos.js');
const html = `<script>var cardsjson = ${JSON.stringify([{ sN: '001', nEN: 'a "]" b', p1a: '0.15' }, { sN: '331b', p1a: '0.00' }])}; var outra = [1];</script>`;
assert.deepStrictEqual(emPrecos(lerCartas(html)), { 1: 0.15, '331b': 0 });
assert.strictEqual(lerCartas('<html>acesso negado</html>'), null);

(async () => {
    const gravadas = [], esperas = [];
    const r = await atualizar({
        fila: ['pk/1/A', 'mg/2/B', 'pk/3/C', 'pk/4/D', 'mg/5/E'], avisar() {}, esperar: async s => { esperas.push(s); },
        consultar: async e => { if (e === 'pk/3/C') throw new Error('403'); return { 1: 2 }; },
        gravar: async e => { gravadas.push(e); return { gravadas: 1 }; }
    });
    assert.deepStrictEqual(gravadas.sort(), ['mg/2/B', 'mg/5/E', 'pk/1/A']); // recusou: não insiste naquele site
    assert.deepStrictEqual(r, { feitas: 3, falhas: ['403'] });
    assert.strictEqual(esperas.length, 4);
    console.log('precos: todos os testes passaram');
})();
