// Fichário de cartas (fichario.html): salas por jogo, folhas de 9 bolsos e a carta em 3D.
// Os dados vêm da aba "cartas" da planilha (?cartas=1). Depende de common.js e fita.js.
// juntas: coleções com poucas cartas dividem a mesma folha, em vez de cada uma começar a sua.
// energia: como o jogo chama a coluna ENERGIA, no singular e no plural.
// Jogo novo: acrescente aqui e coloque as cartas na aba. Jogo sem cartas aparece como "Em breve".
const JOGOS = {
    'Pokémon': { energia: ['Energia', 'energias'], frase: 'As que faltam ficam apagadas no bolso.', verso: 'https://tcg.pokemon.com/assets/img/global/tcg-card-back-2x.jpg' },
    'Magic': { energia: ['Cor', 'cores'], juntas: true, frase: 'Edições clássicas, em ordem de lançamento.', verso: 'https://backs.scryfall.io/normal/0/a/0aeebaf5-8c7d-4636-9e82-8c27447861f7.jpg' },
    'Lorcana': { energia: ['Tinta', 'tintas'], frase: 'Personagens da Disney, com as que faltam apagadas.', verso: 'https://upload.wikimedia.org/wikipedia/en/2/25/Lorcana_Card_Back.png' }
};
const BOLSOS = 9;

// Linhas da aba (a primeira é o cabeçalho) => cartas. Não depende da ordem das colunas.
function lerCartas(linhas) {
    if (!Array.isArray(linhas) || !Array.isArray(linhas[0])) return null; // o servidor antigo devolve a lista de obras
    const coluna = Object.fromEntries(linhas[0].map((nome, i) => [normalizar(nome), i]));
    return linhas.slice(1).map((linha, i) => ({
        linha: i + 2, // na planilha; o painel grava por ela (cartas.js)
        jogo: String(linha[coluna.jogo] ?? '').trim(),
        colecao: String(linha[coluna.colecao] ?? '').trim(),
        numero: String(linha[coluna.numero] ?? '').trim(),
        nome: String(linha[coluna.nome] ?? '').trim(),
        quantidade: Math.max(0, parseInt(linha[coluna.quantidade], 10) || 0),
        foil: Math.max(0, parseInt(linha[coluna.foil], 10) || 0), // quantas dessas cópias são foil
        valor: Math.max(0, Number(linha[coluna.valor]) || 0), // menor preço à venda, em reais, por cópia; 0 = sem cotação
        energia: String(linha[coluna.energia] ?? '').trim(), // do Pokémon; no Magic, a cor; no Lorcana, a tinta
        imagem: /^https:\/\//.test(linha[coluna.imagem]) ? String(linha[coluna.imagem]) : ''
    })).filter(c => c.jogo && c.nome).map((c, i) => ({ id: i, ...c, foil: Math.min(c.foil, c.quantidade) }));
}

// Lorcana: a Liga recusa consultas automáticas, então o preço é o de mercado nos EUA (TCGplayer, pela API do Lorcast), convertido para reais.
// A carta é achada pelo código que está na IMAGEM. Devolve { precos: { código: reais }, foil: { código: reais } }
async function buscarPrecosLorcana(colecoes) {
    const ler = async url => {
        const r = await fetch(url, { signal: AbortSignal.timeout(5000) });
        if (!r.ok) throw new Error(`${url}: ${r.status}`);
        return r.json();
    };
    const [edicoes, cambio] = await Promise.all([ler('https://api.lorcast.com/v0/sets'), ler('https://api.frankfurter.dev/v1/latest?base=USD&symbols=BRL')]);
    const listas = await Promise.all(edicoes.results.filter(e => colecoes.includes(e.name)).map(e => ler(`https://api.lorcast.com/v0/sets/${e.id}/cards`)));
    const precosDe = tipo => Object.fromEntries(listas.flat().map(c => [c.id, Math.round((c.prices?.[tipo] || 0) * cambio.rates.BRL * 100) / 100]).filter(([, reais]) => reais > 0));
    return { precos: precosDe('usd'), foil: precosDe('usd_foil') };
}

// Preenche o valor das cartas de Lorcana sem VALOR na planilha. Consulta uma vez por dia; se falhar, vale a última consulta
async function cotarLorcana(cartas) {
    const semValor = cartas.filter(c => c.jogo === 'Lorcana' && !c.valor);
    if (!semValor.length) return;
    const colecoes = [...new Set(semValor.map(c => c.colecao))];
    let guardado = null;
    try { guardado = JSON.parse(localStorage.getItem('precosLorcana')); } catch (e) { /* estragado: busca de novo */ }
    if (!guardado?.foil || Date.now() - guardado.quando > 864e5 || colecoes.some(c => !guardado.colecoes.includes(c))) {
        try {
            guardado = { quando: Date.now(), colecoes, ...await buscarPrecosLorcana(colecoes) };
            try { localStorage.setItem('precosLorcana', JSON.stringify(guardado)); } catch (e) { /* cache cheio: segue sem */ }
        } catch (e) { console.warn('Sem os preços novos de Lorcana.', e); }
    }
    semValor.forEach(c => {
        const codigo = /crd_\w+/.exec(c.imagem)?.[0], normal = guardado?.precos[codigo] || 0, foil = guardado?.foil?.[codigo] || 0;
        c.valor = c.foil ? foil || normal : normal || foil; // as mais raras só existem em foil
        c.valorNormal = foil && c.foil && c.foil < c.quantidade ? normal : 0; // só quando há cópias dos dois tipos: aí o valor é o da foil
        c.valorEua = c.valor > 0;
    });
}

// Quanto valem todas as cópias da carta, com as foil pelo preço delas
const valorDasCopias = c => c.foil * c.valor + (c.quantidade - c.foil) * (c.valorNormal || c.valor);

// Só há o que completar (temFaltantes) quando a aba também lista as cartas que faltam, com quantidade 0
function contarCartas(cartas) {
    const minhas = cartas.filter(c => c.quantidade);
    return { distintas: minhas.length, copias: minhas.reduce((n, c) => n + c.quantidade, 0), total: cartas.length, temFaltantes: minhas.length < cartas.length };
}

// Coleções na ordem da aba: [[nome, cartas], ...]
function porColecao(cartas) {
    const grupos = new Map();
    cartas.forEach(c => grupos.has(c.colecao) ? grupos.get(c.colecao).push(c) : grupos.set(c.colecao, [c]));
    return [...grupos];
}

function emFolhas(cartas) {
    const folhas = [];
    porColecao(cartas).forEach(([colecao, lista]) => lista.forEach((carta, i) => {
        const atual = folhas.at(-1);
        const cabe = atual && atual.cartas.length < BOLSOS && (i || (JOGOS[carta.jogo]?.juntas && atual.cartas[0].jogo === carta.jogo));
        if (!cabe) return folhas.push({ colecoes: [colecao], cartas: [carta] });
        atual.cartas.push(carta);
        if (!i) atual.colecoes.push(colecao);
    }));
    return folhas;
}

// Ordem das cartas. A da aba (coleção e número) é a padrão; nas outras, coleções diferentes dividem a folha
const ORDENS = {
    energia: (a, b) => !a.energia - !b.energia || a.energia.localeCompare(b.energia, 'pt-BR'),
    valor: (a, b) => b.valor - a.valor // sem cotação vai para o fim
};
function folhasEmOrdem(cartas, ordem) {
    if (!Object.hasOwn(ORDENS, ordem)) return emFolhas(cartas);
    const lista = [...cartas].sort(ORDENS[ordem]), folhas = [];
    for (let i = 0; i < lista.length; i += BOLSOS) {
        const parte = lista.slice(i, i + BOLSOS), rotulo = c => ordem === 'energia' ? c.energia || 'Sem energia' : c.valor ? emReais(c.valor) : 'Sem cotação';
        const nomes = [...new Set(parte.map(rotulo))];
        folhas.push({ colecoes: ordem === 'valor' && nomes.length > 1 ? [`${nomes[0]} a ${nomes.at(-1)}`.replace('a Sem', 'até sem')] : nomes, cartas: parte });
    }
    return folhas;
}

// Filtros de energia e preço, no fichário e no painel. Faixa de preço: de (inclusive) até (sem incluir), em reais
const FAIXAS = { '0-1': 'Menos de R$ 1', '1-10': 'R$ 1 a R$ 10', '10-50': 'R$ 10 a R$ 50', '50-200': 'R$ 50 a R$ 200', '200-': 'R$ 200 ou mais' };
const naFaixa = (valor, faixa) => {
    if (!FAIXAS[faixa]) return true;
    const [de, ate] = faixa.split('-');
    return valor > 0 && valor >= Number(de) && (!ate || valor < Number(ate));
};
const opcoesDePreco = () => '<option value="">Todos os preços</option>' + Object.entries(FAIXAS).map(([faixa, nome]) => `<option value="${faixa}">${nome}</option>`).join('');
// Preenche o <select> com as energias dessas cartas e mantém a escolhida, se ainda existir
function listarEnergias(campo, cartas, escolhida, jogo) {
    const nomes = [...new Set(cartas.map(c => c.energia).filter(Boolean))].sort((a, b) => a.localeCompare(b, 'pt-BR'));
    campo.innerHTML = `<option value="">Todas as ${JOGOS[jogo]?.energia[1] || 'energias e cores'}</option>` + nomes.map(n => `<option>${esc(n)}</option>`).join('');
    campo.value = nomes.includes(escolhida) ? escolhida : '';
    campo.hidden = !nomes.length;
}

const emReais = v => v.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });

// Imagem menor, para os bolsos. Nas telas comuns ela é a mais nítida, porque já tem quase o tamanho do bolso
const cartaPequena = url => url.replace('/high.webp', '/low.webp').replace(/_LG\.png$/, '_SM.png').replace('scryfall.io/normal/', 'scryfall.io/small/').replace('lorcast.io/card/digital/normal/', 'lorcast.io/card/digital/small/');
// Nas telas de celular (2x ou mais) a menor de Magic e a de Lorcana borram. A "grid" do Scryfall é a normal em WEBP, com metade do peso
const cartaNitida = url => cartaPequena(url).replace(/(scryfall\.io\/)small(\/.+)\.jpg/, '$1grid$2.webp').replace('lorcast.io/card/digital/small/', 'lorcast.io/card/digital/normal/');

// A lista guardada no aparelho pode ser mais velha que o link: ela já tem o jogo, a coleção e a carta que ele pede?
const atendeAoLink = (cartas, jogo, colecao, carta) => (!jogo || cartas.some(c => c.jogo === jogo)) && (!colecao || cartas.some(c => c.colecao === colecao)) && !(carta > cartas.length);

// Curiosidades que o Berninho conta (berninho.js)
function curiosidadesDasCartas(cartas) {
    if (!cartas.length) return [];
    const geral = contarCartas(cartas), fatos = [];
    const jogos = Object.keys(JOGOS).map(j => [j, contarCartas(cartas.filter(c => c.jogo === j)).copias]).filter(([, n]) => n);
    fatos.push(`O fichário do Berne tem ${geral.copias} cartas: ${new Intl.ListFormat('pt-BR').format(jogos.map(([j, n]) => `${n} de ${j}`))}.`);
    const maisRepetida = cartas.reduce((a, b) => b.quantidade > a.quantidade ? b : a);
    if (maisRepetida.quantidade > 1) fatos.push(`A carta mais repetida daqui é "${maisRepetida.nome}", com ${maisRepetida.quantidade} cópias. Alguém quer trocar?`);
    const [perto] = porColecao(cartas).map(([nome, lista]) => [nome, contarCartas(lista)]).filter(([, n]) => n.temFaltantes)
        .sort((a, b) => b[1].distintas / b[1].total - a[1].distintas / a[1].total);
    if (perto) fatos.push(`A coleção mais perto de fechar é "${perto[0]}": ${perto[1].distintas} de ${perto[1].total} cartas.`);
    return fatos;
}

let cartas = [];
(function abrirFichario() {
    if (typeof document === 'undefined' || !document.getElementById('fichario')) return; // teste no Node e painel (cartas.js)
    const $ = id => document.getElementById(id);
    const parametros = lerParametros();
    let jogo = parametros.get('jogo') || '', colecao = parametros.get('colecao') || '', folha = Math.max(0, parseInt(parametros.get('folha'), 10) - 1 || 0);
    let soMinhas = parametros.get('minhas') === '1', folhas = [], aberta = null;
    $('searchInput').value = parametros.get('q') || '';
    let energia = parametros.get('energia') || '';
    $('preco').innerHTML = opcoesDePreco();
    $('preco').value = parametros.get('preco') in FAIXAS ? parametros.get('preco') : '';
    $('ordem').value = Object.hasOwn(ORDENS, parametros.get('ordem')) ? parametros.get('ordem') : '';
    const telaLarga = matchMedia('(min-width: 900px), (min-width: 560px) and (max-height: 500px)');
    const porVez = () => telaLarga.matches ? 2 : 1;
    const milhar = n => n.toLocaleString('pt-BR');

    function gravarEstado() {
        gravarParametros({ q: $('searchInput').value.trim(), jogo, colecao, energia, preco: $('preco').value, ordem: $('ordem').value, minhas: soMinhas ? '1' : '', folha: folha ? folha + 1 : '', carta: aberta ? aberta.id + 1 : '' });
    }

    function desenharSalas() {
        $('salas').innerHTML = Object.entries(JOGOS).map(([nome, { frase }]) => {
            const n = contarCartas(cartas.filter(c => c.jogo === nome));
            return `<button type="button" class="painel sala-jogo" data-jogo="${esc(nome)}" aria-pressed="${jogo === nome}" ${n.total ? '' : 'disabled'}>
                <span class="titulo">${esc(nome)}</span><span>${esc(frase)}</span>
                <b>${n.total ? `${milhar(n.copias)} cartas, ${milhar(n.distintas)} diferentes` : 'Em breve'}</b></button>`;
        }).join('');
    }

    function desenharColecoes() {
        const lista = jogo ? porColecao(cartas.filter(c => c.jogo === jogo)) : [];
        $('colecoes').innerHTML = !lista.length ? '' : `<button type="button" class="botao" data-colecao="" aria-pressed="${!colecao}">Todas</button>` + lista.map(([nome, l]) => {
            const n = contarCartas(l), parte = Math.round(n.distintas / n.total * 100);
            return `<button type="button" class="botao" data-colecao="${esc(nome)}" aria-pressed="${colecao === nome}">${esc(nome)}
                <small>${n.temFaltantes ? `${n.distintas} de ${n.total}` : n.distintas}</small>${n.temFaltantes ? `<span class="progresso" style="--parte:${parte}%"></span>` : ''}</button>`;
        }).join('');
        const temFaltantes = contarCartas(cartas.filter(c => (!jogo || c.jogo === jogo) && (!colecao || c.colecao === colecao))).temFaltantes;
        $('soMinhas').hidden = !temFaltantes;
        $('soMinhas').setAttribute('aria-pressed', soMinhas);
    }

    function filtrar() {
        const busca = normalizar($('searchInput').value);
        return cartas.filter(c => (!jogo || c.jogo === jogo) && (!colecao || c.colecao === colecao) && (!soMinhas || c.quantidade)
            && (!energia || c.energia === energia) && naFaixa(c.valor, $('preco').value)
            && (!busca || normalizar(`${c.nome} ${c.colecao} ${c.numero}`).includes(busca)));
    }

    const htmlBolso = c => !c ? '<span class="bolso"></span>' : `<button type="button" class="bolso ${c.foil ? 'foil' : c.quantidade ? '' : 'falta'}" data-carta="${c.id}" title="${esc(c.nome)}"
        aria-label="${esc(`${c.nome}, ${c.colecao}${c.numero ? ' nº ' + c.numero : ''}, ${c.quantidade ? c.quantidade + (c.quantidade > 1 ? ' cópias' : ' cópia') : 'falta'}${c.foil ? `, ${c.foil} foil` : ''}`)}">
        <span class="bolso-nome">${esc(c.nome)}</span>${c.imagem ? `<img src="${esc(cartaPequena(c.imagem))}" srcset="${esc(cartaNitida(c.imagem))} 2x" alt="" loading="lazy">` : ''}
        ${c.quantidade > 1 ? `<b class="bolso-copias">x${c.quantidade}</b>` : ''}${c.quantidade ? '' : '<b class="bolso-falta">falta</b>'}</button>`;

    function desenharFolhas() {
        folha = Math.max(0, Math.min(folha, folhas.length - 1));
        folha -= folha % porVez();
        const vista = folhas.slice(folha, folha + porVez());
        $('folhas').innerHTML = !vista.length ? '<p class="folha-vazia">Nenhuma carta por aqui.</p>' : vista.map((f, i) => `<section class="folha" aria-label="Folha ${folha + i + 1}">
            <h2 title="${esc(f.colecoes.join(' · '))}">${esc(f.colecoes.join(' · '))}</h2><div class="bolsos">${Array.from({ length: BOLSOS }, (_, j) => htmlBolso(f.cartas[j])).join('')}</div></section>`).join('');
        // Sem a versão menor: tenta a da planilha. Fora do ar ou ainda sem imagem: fica o nome, que está atrás dela
        $('folhas').querySelectorAll('img').forEach(img => img.addEventListener('error', () => {
            if (!img.srcset) return img.remove();
            img.srcset = '';
            img.src = cartas[img.parentElement.dataset.carta].imagem;
        }));
        $('contagem').textContent = folhas.length ? `Folha ${folha + 1}${vista.length > 1 ? ` e ${folha + 2}` : ''} de ${folhas.length}` : '';
        $('irPara').hidden = folhas.length <= porVez();
        $('irPara').innerHTML = folhas.map((_, i) => i).filter(i => i % porVez() === 0).map(i => {
            const [primeira, ...outras] = new Set(folhas.slice(i, i + porVez()).flatMap(f => f.colecoes));
            return `<option value="${i}" ${i === folha ? 'selected' : ''}>Folha ${i + 1} · ${esc(primeira)}${outras.length ? ` e mais ${outras.length}` : ''}</option>`;
        }).join('');
        $('anterior').disabled = !folha;
        $('proxima').disabled = folha + porVez() >= folhas.length;
        gravarEstado();
    }

    function atualizar(manterFolha) {
        if (!manterFolha) folha = 0;
        const daSala = cartas.filter(c => !jogo || c.jogo === jogo), semPreco = !daSala.some(c => c.valor);
        listarEnergias($('energia'), daSala, energia, jogo);
        energia = $('energia').value;
        // Sala sem nenhuma cotação: não há preço para filtrar nem ordenar
        const [, porEnergia, porValor] = $('ordem').options;
        porEnergia.textContent = `Ordem: ${(JOGOS[jogo]?.energia[0] || 'energia ou cor').toLowerCase()}`;
        $('preco').hidden = porValor.hidden = porValor.disabled = semPreco; // no iPhone o hidden não esconde a opção; o disabled trava
        if (semPreco) { $('preco').value = ''; if (porValor.selected) $('ordem').value = ''; }
        const achadas = filtrar();
        folhas = folhasEmOrdem(achadas, $('ordem').value);
        desenharSalas();
        desenharColecoes();
        desenharFolhas();
        avisarSemResultado(cartas.length > 0 && !achadas.length);
    }

    function irParaFolha(destino) {
        const direcao = Math.sign(destino - folha);
        folha = destino;
        desenharFolhas();
        if (!matchMedia('(prefers-reduced-motion: reduce)').matches) $('folhas').querySelectorAll('.folha').forEach(f => f.animate([{ opacity: 0.2, transform: `translateX(${direcao * 40}px)` }, { opacity: 1, transform: 'none' }], { duration: 300, easing: 'ease-out' }));
    }

    function abrirCarta(c) {
        aberta = c;
        const verso = JOGOS[c.jogo]?.verso;
        const item = { codigo: 'carta', titulo: c.nome, formato: c.jogo, edicao: c.colecao, capa: c.imagem };
        fotos = verso ? { carta: { verso } } : {}; // montarFita busca o verso aqui
        montarFita($('cartaPalco'), item, { largura: 63, altura: 88 }, c.imagem ? `<img src="${esc(c.imagem)}" alt="${esc(c.nome)}">` : `<span class="exposta-titulo">${esc(c.nome)}</span>`);
        const fita = $('cartaPalco').querySelector('.fita');
        fita.classList.toggle('falta', !c.quantidade);
        fita.classList.toggle('foil', c.foil > 0);
        const copias = c.foil ? `${c.quantidade} (${c.foil < c.quantidade ? c.foil + ' ' : ''}foil)` : c.quantidade || 'Ainda falta';
        const preco = v => v && (c.valorEua ? `cerca de ${emReais(v)} (preço nos EUA)` : 'a partir de ' + emReais(v));
        const dados = [['Coleção', c.colecao], ['Número', c.numero], [JOGOS[c.jogo]?.energia[0] || 'Energia', c.energia], ['Cópias', copias], ['Valor de mercado', preco(c.valorNormal || c.valor)], ['Valor da foil', c.valorNormal && preco(c.valor)]].filter(([, v]) => v);
        $('cartaDados').dataset.jogo = c.jogo; // escolhe a letra do nome (temas.css)
        $('cartaDados').innerHTML = `<h2 class="titulo">${esc(c.nome)}</h2><dl>${dados.map(([k, v]) => `<div><dt>${k}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>`;
        $('modalDetalhes').classList.remove('hidden');
        gravarEstado();
    }
    function fecharCarta() {
        aberta = null;
        $('modalDetalhes').classList.add('hidden');
        gravarEstado();
    }

    // Usados pelo Berninho
    window.entrarNaSala = () => { jogo = colecao = energia = $('preco').value = ''; soMinhas = false; atualizar(); };
    window.surpreender = () => { const minhas = filtrar().filter(c => c.quantidade); if (minhas.length) abrirCarta(minhas[Math.floor(Math.random() * minhas.length)]); };

    $('salas').addEventListener('click', e => {
        const nome = e.target.closest('[data-jogo]')?.dataset.jogo;
        if (!nome) return;
        jogo = jogo === nome ? '' : nome; // clicar de novo mostra todos os jogos
        colecao = '';
        atualizar();
        $('salas').querySelector(`[data-jogo="${CSS.escape(nome)}"]`).focus();
    });
    $('colecoes').addEventListener('click', e => {
        const botao = e.target.closest('[data-colecao]');
        if (!botao) return;
        const rolagem = $('colecoes').scrollLeft;
        colecao = botao.dataset.colecao;
        atualizar();
        $('colecoes').scrollLeft = rolagem;
        $('colecoes').querySelector(`[data-colecao="${CSS.escape(colecao)}"]`).focus({ preventScroll: true });
    });
    $('folhas').addEventListener('click', e => {
        const bolso = e.target.closest('[data-carta]');
        if (bolso) abrirCarta(cartas[bolso.dataset.carta]);
    });
    $('soMinhas').addEventListener('click', () => { soMinhas = !soMinhas; atualizar(); });
    $('energia').addEventListener('change', e => { energia = e.target.value; atualizar(); });
    $('preco').addEventListener('change', () => atualizar());
    $('ordem').addEventListener('change', () => atualizar());
    $('surpresa').addEventListener('click', surpreender);
    $('searchInput').addEventListener('input', () => atualizar());
    $('anterior').addEventListener('click', () => irParaFolha(folha - porVez()));
    $('proxima').addEventListener('click', () => irParaFolha(folha + porVez()));
    $('irPara').addEventListener('change', e => irParaFolha(Number(e.target.value)));
    $('fecharCarta').addEventListener('click', fecharCarta);
    $('modalDetalhes').addEventListener('click', e => { if (e.target === e.currentTarget) fecharCarta(); });
    tornarModalAcessivel('modalDetalhes', fecharCarta, 'Carta');
    telaLarga.addEventListener('change', () => desenharFolhas());
    // Setas do teclado e o dedo viram a folha
    document.addEventListener('keydown', e => {
        if (aberta || e.target.matches('input, select') || !['ArrowLeft', 'ArrowRight'].includes(e.key)) return;
        $(e.key === 'ArrowLeft' ? 'anterior' : 'proxima').click();
    });
    let toque = null;
    $('folhas').addEventListener('touchstart', e => { toque = e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
    $('folhas').addEventListener('touchend', e => {
        if (!toque) return;
        const dx = e.changedTouches[0].clientX - toque.x, dy = e.changedTouches[0].clientY - toque.y;
        if (Math.abs(dx) > 60 && Math.abs(dx) > 2 * Math.abs(dy)) $(dx > 0 ? 'anterior' : 'proxima').click();
    }, { passive: true });

    let mostrou = false;
    async function receber(linhas, guardadas) {
        const lidas = lerCartas(linhas);
        if (!lidas || (guardadas && !atendeAoLink(lidas, jogo, colecao, parametros.get('carta')))) return false;
        await cotarLorcana(lidas); // antes de mostrar: o link pode pedir a ordem ou a faixa de preço
        cartas = lidas;
        if (jogo && !cartas.some(c => c.jogo === jogo)) jogo = '';
        if (colecao && !cartas.some(c => c.colecao === colecao)) colecao = '';
        const n = contarCartas(cartas);
        $('total').textContent = `${milhar(n.copias)} cartas.`;
        $('carregando').hidden = true;
        $('fichario').hidden = false;
        atualizar(true);
        if (!mostrou && parametros.get('carta')) { const c = cartas[parametros.get('carta') - 1]; if (c) abrirCarta(c); }
        return mostrou = true;
    }
    (async () => {
        let guardado = localStorage.getItem('cartasCache');
        try { if (guardado) await receber(JSON.parse(guardado), true); } catch (e) { guardado = null; localStorage.removeItem('cartasCache'); }
        try {
            const texto = await (await fetch(API_URL + '?cartas=1')).text();
            if (texto === guardado && mostrou) return;
            if (!await receber(JSON.parse(texto))) throw new Error('Resposta sem as cartas.');
            try { localStorage.setItem('cartasCache', texto); } catch (e) { /* cache cheio: segue sem */ }
        } catch (erro) {
            console.warn('Falha ao buscar as cartas.', erro);
            if (!mostrou && !(guardado && await receber(JSON.parse(guardado)))) $('carregando').textContent = 'Não consegui abrir o fichário agora. Tente de novo em instantes.';
        }
    })();
})();
