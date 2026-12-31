// Cartas do painel admin: muda as quantidades da aba "cartas". As mudanças se juntam na tela e vão todas de uma vez.
// Depende de common.js (postar, obterSenha, esc, normalizar) e fichario.js (lerCartas, cotarLorcana, valorDasCopias, porColecao, cartaPequena, emReais, filtros).

(function painelCartas() {
    const POR_VEZ = 48, MAXIMO = 999; // MAXIMO também está em Planilha.gs (salvarCartas)
    const painel = document.getElementById('painelCartas'), $ = id => document.getElementById(id);
    const mudancas = new Map(); // linha da planilha => quantidade nova
    let linhas = null, lista = [], quantas = POR_VEZ;
    const quantidadeDaCarta = c => mudancas.get(c.linha) ?? c.quantidade;

    async function carregar() {
        $('cartasAviso').textContent = 'Carregando as cartas...';
        try {
            const resposta = await (await fetch(API_URL + '?cartas=1')).json();
            const lidas = lerCartas(resposta);
            if (!lidas) throw new Error('Resposta sem as cartas.');
            await cotarLorcana(lidas);
            linhas = resposta;
            lista = lidas;
        } catch (e) {
            console.error(e);
            $('cartasAviso').textContent = 'Não consegui carregar as cartas. Feche e abra este painel para tentar de novo.';
            return;
        }
        mudancas.clear();
        const jogo = $('cartasJogo').value;
        $('cartasJogo').innerHTML = '<option value="">Todos os jogos</option>' + [...new Set(lista.map(c => c.jogo))].map(j => `<option>${esc(j)}</option>`).join('');
        $('cartasJogo').value = lista.some(c => c.jogo === jogo) ? jogo : '';
        listarColecoes($('cartasColecao').value);
        const minhas = lista.filter(c => c.quantidade), semValor = minhas.filter(c => !c.valor).length;
        $('cartasValor').textContent = minhas.length === semValor ? '' : `Valor de mercado das minhas cartas: a partir de ${emReais(minhas.reduce((n, c) => n + valorDasCopias(c), 0))}${semValor ? ` (${semValor} sem cotação)` : ''}${minhas.some(c => c.valorEua) ? '. Lorcana entra pelo preço nos EUA, atualizado todo dia.' : ''}`;
        $('cartasArea').hidden = false;
        desenhar();
        consultarPrecos();
    }

    // Preços: aqui só entra o pedido; quem busca é o atalho do computador (ferramentas/atualizar-precos.js)
    function mostrarPrecos({ fila, total, fim }) {
        $('precosArea').hidden = false;
        $('precosAviso').textContent = fila.length ? `Pedido anotado: faltam ${fila.length} de ${total} ${total === 1 ? 'edição' : 'edições'}. Abra o atalho "Atualizar preços" no computador para buscar.`
            : fim ? `Preços atualizados em ${new Date(fim).toLocaleString('pt-BR', { dateStyle: 'short', timeStyle: 'short' })}.` : '';
    }
    async function consultarPrecos() {
        try {
            const andamento = await (await fetch(API_URL + '?precos=1')).json();
            if (Array.isArray(andamento.fila)) mostrarPrecos(andamento); // o servidor antigo não tem: o botão nem aparece
        } catch (e) { console.warn('Sem o andamento dos preços.', e); }
    }
    async function pedirPrecos() {
        const jogo = $('cartasJogo').value, colecao = $('cartasColecao').value;
        const senha = await obterSenha(`Atualizar os preços: ${colecao || jogo || 'todas as cartas'}`);
        if (!senha) return;
        $('precosAtualizar').disabled = true;
        $('precosAviso').textContent = 'Pedindo...';
        try {
            const resposta = await postar({ acao: 'pedirPrecos', jogo, colecao, senha });
            if (!resposta.sucesso) { $('precosAviso').textContent = resposta.mensagem || resposta.erro || 'Não consegui pedir os preços.'; return; }
            mostrarPrecos(resposta.andamento);
        } catch (e) {
            console.error(e);
            $('precosAviso').textContent = 'Erro ao conectar com a API. Tente de novo.';
        } finally {
            $('precosAtualizar').disabled = false;
        }
    }
    function nomearBotaoDePrecos() {
        const lorcana = $('cartasJogo').value === 'Lorcana'; // não passa pela fila da Liga: atualiza sozinho (cotarLorcana)
        $('precosAtualizar').hidden = lorcana;
        $('precosAviso').classList.toggle('hidden', lorcana); // a data é a da Liga
        $('precosAtualizar').textContent = `💰 Atualizar preços: ${$('cartasColecao').value || $('cartasJogo').value || 'todas as cartas'}`;
    }

    function listarColecoes(escolhida = '') {
        const nomes = porColecao(lista.filter(c => !$('cartasJogo').value || c.jogo === $('cartasJogo').value)).map(([nome]) => nome);
        $('cartasColecao').innerHTML = '<option value="">Todas as coleções</option>' + nomes.map(n => `<option>${esc(n)}</option>`).join('');
        $('cartasColecao').value = nomes.includes(escolhida) ? escolhida : '';
        listarEnergias($('cartasEnergia'), lista.filter(c => !$('cartasJogo').value || c.jogo === $('cartasJogo').value), $('cartasEnergia').value, $('cartasJogo').value);
        nomearBotaoDePrecos();
    }

    function desenhar() {
        const jogo = $('cartasJogo').value, colecao = $('cartasColecao').value, busca = normalizar($('cartasBusca').value), energia = $('cartasEnergia').value;
        const achadas = lista.filter(c => (!jogo || c.jogo === jogo) && (!colecao || c.colecao === colecao)
            && (!energia || c.energia === energia) && naFaixa(c.valor, $('cartasPreco').value)
            && (!busca || normalizar(`${c.nome} ${c.colecao} ${c.numero}`).includes(busca)));
        $('cartasAviso').textContent = achadas.length ? `${achadas.length} ${achadas.length === 1 ? 'carta' : 'cartas'}` : 'Nenhuma carta com essa busca.';
        $('cartasLista').innerHTML = achadas.slice(0, quantas).map(c => `<li data-linha="${c.linha}" class="${mudancas.has(c.linha) ? 'mudou' : ''}">
            ${c.imagem ? `<img src="${esc(cartaPequena(c.imagem))}" alt="" loading="lazy">` : '<span class="sem-imagem"></span>'}
            <div><b>${esc(c.nome)}</b><small>${esc(c.colecao)}${c.numero ? ` · nº ${esc(c.numero)}` : ''}${c.valor ? ` · ${emReais(c.valorNormal || c.valor)}` : ''}${c.foil ? ` · ${c.foil} foil${c.valorNormal ? ` a ${emReais(c.valor)}` : ''}` : ''}</small>
            <span class="contador"><button type="button" class="botao" data-soma="-1" aria-label="Tirar uma: ${esc(c.nome)}">−</button>
            <input type="number" inputmode="numeric" min="0" max="${MAXIMO}" value="${quantidadeDaCarta(c)}" aria-label="Quantidade de ${esc(c.nome)}">
            <button type="button" class="botao" data-soma="1" aria-label="Somar uma: ${esc(c.nome)}">+</button></span></div></li>`).join('');
        $('cartasMais').hidden = achadas.length <= quantas;
        contarMudancas();
    }

    function contarMudancas() {
        $('cartasBarra').hidden = !mudancas.size;
        $('cartasSalvar').textContent = `Salvar ${mudancas.size} ${mudancas.size === 1 ? 'mudança' : 'mudanças'}`;
    }

    function mudar(item, valor) {
        const carta = lista.find(c => c.linha === Number(item.dataset.linha));
        const nova = Math.min(MAXIMO, Math.max(0, Math.trunc(valor)));
        if (nova === carta.quantidade) mudancas.delete(carta.linha); else mudancas.set(carta.linha, nova);
        item.classList.toggle('mudou', mudancas.has(carta.linha));
        contarMudancas();
        return nova;
    }

    async function salvar() {
        const senha = await obterSenha('Salvar as quantidades das cartas');
        if (!senha) return;
        const itens = lista.filter(c => mudancas.has(c.linha)).map(c => ({
            linha: c.linha, jogo: c.jogo, colecao: c.colecao, numero: c.numero, nome: c.nome, anterior: c.quantidade, quantidade: mudancas.get(c.linha)
        }));
        $('cartasArea').disabled = true;
        $('cartasSalvar').textContent = 'Salvando...';
        try {
            const resposta = await postar({ acao: 'salvarCartas', itens, senha });
            if (!resposta.sucesso) { alert(resposta.mensagem || resposta.erro || 'Erro ao salvar as cartas.'); return; }
            if (resposta.falhas.length) alert(`Não gravei estas, porque mudaram na planilha depois que você abriu o painel: ${resposta.falhas.join(', ')}.\nVou recarregar a lista para você conferir.`);
            const aviso = `${resposta.salvas} ${resposta.salvas === 1 ? 'carta salva' : 'cartas salvas'}. O fichário já mostra o valor novo.`;
            await carregar();
            $('avisoFoto').textContent = aviso; // faixa fixa no topo: a lista é comprida
            setTimeout(() => { if ($('avisoFoto').textContent === aviso) $('avisoFoto').textContent = ''; }, 6000);
            if (linhas) try { localStorage.setItem('cartasCache', JSON.stringify(linhas)); } catch (e) { /* cache cheio: o fichário busca de novo */ }
        } catch (e) {
            console.error(e);
            alert('Erro ao conectar com a API. As mudanças continuam na tela: tente salvar de novo.');
        } finally {
            $('cartasArea').disabled = false;
            contarMudancas();
        }
    }

    const filtrar = () => { quantas = POR_VEZ; desenhar(); };
    painel.addEventListener('toggle', () => { if (painel.open && !linhas) carregar(); });
    $('cartasJogo').addEventListener('change', () => { listarColecoes(); filtrar(); });
    $('cartasColecao').addEventListener('change', () => { nomearBotaoDePrecos(); filtrar(); });
    $('cartasPreco').innerHTML = opcoesDePreco();
    ['cartasEnergia', 'cartasPreco'].forEach(id => $(id).addEventListener('change', filtrar));
    $('precosAtualizar').addEventListener('click', pedirPrecos);
    $('cartasBusca').addEventListener('input', filtrar);
    $('cartasMais').addEventListener('click', () => { quantas += POR_VEZ; desenhar(); });
    $('cartasLista').addEventListener('click', e => {
        const soma = Number(e.target.closest('[data-soma]')?.dataset.soma);
        if (!soma) return;
        const item = e.target.closest('li'), campo = item.querySelector('input');
        campo.value = mudar(item, (Number(campo.value) || 0) + soma);
    });
    // Campo vazio ou inválido volta ao valor que estava
    $('cartasLista').addEventListener('change', e => {
        const item = e.target.closest('li'), carta = lista.find(c => c.linha === Number(item.dataset.linha));
        e.target.value = mudar(item, e.target.value === '' ? quantidadeDaCarta(carta) : Number(e.target.value));
    });
    $('cartasDesfazer').addEventListener('click', () => { mudancas.clear(); desenhar(); });
    $('cartasSalvar').addEventListener('click', salvar);
    window.addEventListener('beforeunload', e => { if (mudancas.size) e.preventDefault(); });
})();
