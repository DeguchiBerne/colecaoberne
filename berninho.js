// Berninho: o ajudante que fica no canto da tela. A roupa segue o tema da página (temas.css).
// Para mudar o que ele diz, edite FALAS_BERNINHO.
const FALAS_BERNINHO = {
    biblioteca: {
        ola: 'Saudações, nobre visitante! Sou o Berninho, guardião destes livros. Em que posso ajudar?',
        menu: 'Em que posso ajudar, nobre leitor?',
        chegada: 'Bem-vindo à ala dos livros! Troquei até de roupa para a ocasião.',
        vazio: 'Procurei até no porão e não achei nada. Quer que eu limpe a busca?',
        fatos: [
            'Na Idade Média, muitas bibliotecas prendiam os livros à estante com correntes, para ninguém levar embora.',
            'Antes da imprensa, os monges copiavam os livros à mão. Uma Bíblia inteira podia levar mais de um ano!',
            'Por muito tempo os livros foram guardados com a lombada virada para dentro da estante.',
            'A palavra "livro" vem do latim "liber", nome da casca interna das árvores, onde já se escreveu.'
        ]
    },
    banca: {
        ola: 'Extra! Extra! Eu sou o Berninho, o jornaleiro. Quer uma mão para achar um gibi?',
        menu: 'Pois não, freguês! O que vai ser hoje?',
        chegada: 'Bem-vindo à banca! Aqui é só gibi, pode folhear à vontade.',
        vazio: 'Ih, freguês, esse não chegou na banca! Não achei nada com isso. Quer que eu limpe a busca?',
        fatos: [
            '"Gibi" era o nome de uma revista lançada no Brasil em 1939. Ela fez tanto sucesso que virou apelido de todo quadrinho!',
            'O Superman estreou em 1938, na revista Action Comics nº 1.',
            'O Batman apareceu pela primeira vez em 1939, na Detective Comics nº 27.',
            'O Homem-Aranha estreou em 1962, na Amazing Fantasy nº 15, justamente a última edição da revista.',
            'X-Men nº 1, de 1991, vendeu cerca de 8 milhões de exemplares. É o recorde de um gibi americano!',
            'A primeira revista da Mônica chegou às bancas em 1970.'
        ]
    },
    locadora: {
        ola: 'E aí, beleza? Eu sou o Berninho, o dono do pedaço! Quer uma mão para explorar a locadora?',
        menu: 'Manda aí! O que você quer fazer?',
        chegada: 'Chegamos na locadora! Puxe uma cadeira e aperte o play.',
        vazio: 'Putz, game over! Não achei nada com isso. Quer que eu limpe a busca?',
        fatos: [
            'O Super Nintendo chegou oficialmente ao Brasil em 1993, pela Playtronic.',
            'Muita locadora cobrava multa de quem devolvia a fita sem rebobinar!',
            'VHS é a sigla de Video Home System. O formato foi lançado no Japão em 1976.',
            'Nos Estados Unidos, o Game Boy de 1989 vinha com o Tetris na caixa.',
            'Assoprar o cartucho não consertava nada: o que ajudava era tirar e encaixar de novo.'
        ]
    },
    discoteca: {
        ola: 'Som na caixa! Eu sou o Berninho, o DJ da casa. Quer ajuda para escolher um disco?',
        menu: 'Pode pedir a próxima! O que você quer fazer?',
        chegada: 'Chegamos à discoteca! Escolha um disco e aumente o volume.',
        vazio: 'Ih, a agulha pulou! Não achei nada com isso. Quer que eu limpe a busca?',
        fatos: [
            'LP vem de "long play": o disco de 33 rotações que a Columbia lançou em 1948, com uns 20 minutos de cada lado.',
            'O CD chegou às lojas do Japão em outubro de 1982. Um dos primeiros foi "52nd Street", do Billy Joel.',
            'Num LP a música toca de fora para dentro. No CD é o contrário: a leitura começa perto do centro.',
            'Cada lado do LP tem, em geral, um único sulco: uma espiral que vai da borda até o meio.'
        ]
    },
    tcg: {
        ola: 'É hora do duelo! Eu sou o Berninho, o duelista da casa. Quer ajuda para folhear o fichário?',
        menu: 'Sua vez de jogar! O que você quer fazer?',
        chegada: 'Chegamos ao salão das cartas! Escolha uma mesa e abra o fichário.',
        vazio: 'Comprei, comprei e não veio nada com isso. Quer que eu limpe a busca?',
        fatos: [
            'Magic: The Gathering, de 1993, foi criado por Richard Garfield, um professor de matemática. É considerado o primeiro card game colecionável moderno.',
            'As primeiras cartas de Pokémon saíram no Japão em outubro de 1996.',
            'Lorcana é o caçula do fichário: foi lançado em 2023.',
            'Embaralhar sete vezes, daquele jeito de cascata, já basta para misturar bem um baralho de 52 cartas.'
        ]
    },
    admin: {
        ola: 'Acesso liberado. Eu sou o Berninho, o administrador. Quer ajuda com o painel?',
        menu: 'Sistema no ar. O que vamos resolver?',
        chegada: 'Bem-vindo ao escritório! Daqui eu cuido da biblioteca, da banca, da locadora, das cartas e dos discos. Mexa com calma!',
        vazio: 'Nenhum registro encontrado. Confira o título e tente de novo.',
        fatos: [
            'Em 1947, a equipe do computador Mark II achou uma mariposa presa na máquina e colou o inseto no diário: "primeiro caso real de um bug encontrado".',
            'A primeira planilha para computador pessoal foi o VisiCalc, de 1979. Esta coleção também mora numa planilha!',
            'O clipe que ajudava no Office 97 é meu parente distante. Prometo aparecer menos que ele!',
            'Faça um Backup JSON antes de uma mudança grande. Administrador prevenido dorme enrolado e tranquilo.'
        ]
    }
};

// Curiosidades tiradas do próprio acervo (itens com as chaves em minúsculas). Com "onde", só falam daquele ambiente.
function curiosidadesDoAcervo(lista, onde = '') {
    if (onde) lista = lista.filter(o => ambienteDe(o.formato) === onde);
    if (!lista.length) return [];
    const conta = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
    const quantos = quem => lista.filter(o => ambienteDe(o.formato) === quem).length;
    const jogos = lista.filter(o => ehJogo(o.formato)).length, filmes = quantos('locadora') - jogos;
    const lps = lista.filter(o => formaDe(o.formato) === 'lp').length, cds = quantos('discoteca') - lps;
    const partes = [[quantos('banca'), 'gibi ou coleção de quadrinhos', 'gibis e coleções de quadrinhos'], [quantos('biblioteca'), 'livro', 'livros'], [filmes, 'filme', 'filmes'], [jogos, 'jogo', 'jogos'], [lps, 'LP', 'LPs'], [cds, 'CD', 'CDs']]
        .filter(([n]) => n).map(p => conta(...p));
    const edicoes = lista.reduce((soma, o) => soma + numerosDe(o.adquirido).length, 0);
    const familia = lista.filter(o => !normalizar(o['estilo literário']).includes('erotic'));
    const maiores = familia.map(o => [String(o.titulo).trim(), numerosDe(o.adquirido).length])
        .filter(([, n]) => n > 1).sort((a, b) => b[1] - a[1]).slice(0, 3);
    const estilos = {};
    familia.forEach(o => { const e = String(o['estilo literário'] || '').trim(); if (e) estilos[e] = (estilos[e] || 0) + 1; });
    const [estilo] = Object.entries(estilos).sort((a, b) => b[1] - a[1]);
    const fatos = [`${onde ? `A ${onde}` : 'A coleção'} do Berne tem ${partes.join(', ').replace(/, ([^,]*)$/, ' e $1')}.`];
    if (edicoes > lista.length) fatos.push(`Contando cada número das coleções, são ${edicoes} edições na estante!`);
    maiores.forEach(([titulo, n], i) => fatos.push(`${i ? 'Uma das maiores coleções' : 'A maior coleção'} daqui é "${titulo}", com ${n} edições.`));
    if (estilo) fatos.push(`O estilo que mais aparece por aqui é "${estilo[0]}", com ${estilo[1]} obras.`);
    return fatos;
}

let avisarSemResultado = () => {}; // o acervo chama a cada busca

(function iniciarBerninho() {
    if (typeof document === 'undefined') return; // teste no Node
    const noPainel = !!document.getElementById('wrapperAdmin');
    const noAcervo = !noPainel && !!document.getElementById('searchInput'), noFichario = !!document.getElementById('fichario');
    const lembrar = (chave, valor) => { try { localStorage.setItem(chave, valor); } catch (e) { /* sem espaço: só não lembra */ } };
    const semMovimento = matchMedia('(prefers-reduced-motion: reduce)');

    const raiz = document.createElement('aside');
    raiz.className = noPainel ? 'berninho tema-admin' : 'berninho';
    raiz.setAttribute('aria-label', 'Berninho, o ajudante');
    raiz.innerHTML = `
        <div class="berninho-balao painel" hidden>
            <button type="button" class="berninho-fechar" aria-label="Fechar o balão">✕</button>
            <p role="status"></p>
            <div class="berninho-opcoes"></div>
        </div>
        <button type="button" class="berninho-corpo" aria-expanded="false"></button>`;
    document.body.append(raiz);
    const balao = raiz.querySelector('.berninho-balao'), texto = raiz.querySelector('p');
    const opcoes = raiz.querySelector('.berninho-opcoes'), corpo = raiz.querySelector('.berninho-corpo');

    const temas = Object.keys(FALAS_BERNINHO);
    const temaDe = el => temas.find(t => el.classList.contains('tema-' + t));
    const tema = () => temaDe(raiz) || temaDe(document.body) || 'biblioteca';
    const falas = () => FALAS_BERNINHO[tema()];

    // Movimentos, na ordem das linhas da imagem: 36 quadros cada, todos começando com ele em pé
    const MOVIMENTOS = ['parado', 'falando', 'festa', 'enrolar'];
    let quadros, sono, dormindo = false, despertando = false, proximo;
    function mover(nome, { vezes = 1, volta = false, depois = null } = {}) {
        if (quadros) quadros.cancel();
        corpo.style.backgroundPositionY = MOVIMENTOS.indexOf(nome) * 100 / 3 + '%';
        if (semMovimento.matches) { corpo.style.backgroundPositionX = nome === 'enrolar' ? '100%' : '0%'; return; }
        quadros = corpo.animate({ backgroundPositionX: ['0%', '100%'] }, {
            duration: volta ? 1200 : 3000, iterations: vezes, direction: volta ? 'reverse' : 'normal', easing: 'steps(36, jump-none)', fill: 'forwards'
        });
        quadros.onfinish = depois;
    }
    const ficarParado = () => mover('parado', { vezes: 4, depois: () => mover('festa', { depois: ficarParado }) });
    function animar(nome, mensagem = '') {
        const falarUmPouco = () => mover('falando', { vezes: Math.ceil(mensagem.length / 45) || 1, depois: ficarParado });
        proximo = nome === 'parado' ? ficarParado : nome === 'festa' ? () => mover('festa', { depois: falarUmPouco }) : falarUmPouco;
        if (dormindo && !semMovimento.matches) { // desenrola antes de fazer o que foi pedido
            despertando = true;
            mover('enrolar', { volta: true, depois: () => { despertando = false; proximo(); } });
        } else if (!despertando) proximo();
        dormindo = false;
        raiz.classList.remove('berninho-dormindo');
    }
    function dormir() {
        if (!balao.hidden || quieto()) return;
        dormindo = true;
        raiz.classList.add('berninho-dormindo');
        mover('enrolar');
    }
    function acordar() {
        clearTimeout(sono);
        sono = setTimeout(dormir, 25000);
    }

    // botoes: [[rótulo, ação], ...]
    function falar(mensagem, botoes = [], nome = 'falando') {
        const tinhaFoco = opcoes.contains(document.activeElement);
        texto.textContent = mensagem;
        opcoes.replaceChildren(...botoes.map(([rotulo, acao]) => {
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'botao';
            b.textContent = rotulo;
            b.addEventListener('click', acao);
            return b;
        }));
        balao.hidden = false;
        corpo.setAttribute('aria-expanded', 'true');
        if (tinhaFoco) (opcoes.querySelector('button') || corpo).focus({ preventScroll: true });
        animar(nome, mensagem);
        acordar();
    }
    function calar() {
        const tinhaFoco = balao.contains(document.activeElement);
        balao.hidden = true;
        corpo.setAttribute('aria-expanded', 'false');
        if (tinhaFoco) corpo.focus({ preventScroll: true });
        animar('parado');
        acordar();
    }

    const VOLTAR = ['Outra ajuda', () => menu()];
    function mostrar(seletor, mensagem, botoes = [VOLTAR]) {
        const alvo = document.querySelector(seletor);
        falar(mensagem, botoes);
        if (!alvo) return;
        alvo.scrollIntoView({ block: 'center', behavior: semMovimento.matches ? 'auto' : 'smooth' });
        alvo.classList.add('berninho-alvo');
        setTimeout(() => alvo.classList.remove('berninho-alvo'), 4000);
    }

    function acervo() {
        if (noAcervo) return colecao;
        try { // na entrada e no painel, usa a lista guardada da última visita
            return JSON.parse(localStorage.getItem('acervoCache')).map(o => Object.fromEntries(Object.entries(o).map(([c, v]) => [c.trim().toLowerCase(), v])));
        } catch (e) { return []; }
    }
    let contados = [];
    function curiosidade() {
        const todos = [...falas().fatos, ...(noFichario ? curiosidadesDasCartas(cartas) : curiosidadesDoAcervo(acervo(), noAcervo ? tema() : ''))];
        let novos = todos.filter(f => !contados.includes(f));
        if (!novos.length) { contados = []; novos = todos; }
        const fato = novos[Math.floor(Math.random() * novos.length)];
        contados.push(fato);
        falar(fato, [['Conte outra', curiosidade], VOLTAR], 'festa');
    }

    function menu() {
        const abrir = (painel, mensagem) => () => { document.querySelector(painel).open = true; mostrar(painel + ' summary', mensagem); };
        const noCelular = noPainel && !document.getElementById('loteValor').offsetParent;
        const ajuda = noPainel ? [
            ...(noCelular ? [['Mandar uma foto', () => mostrar('#searchInput', 'Busque o título aqui. No cartão da obra, o botão da câmera troca a capa. Nas coleções, o Álbum guarda uma foto por número.')]] : []),
            ['Editar uma obra', () => mostrar('#searchInput', 'Busque aqui pelo título. Na linha da obra ficam os botões Editar e Excluir e, nas coleções, o Álbum.')],
            ...(noCelular ? [] : [['Mudar várias de uma vez', () => mostrar('#loteValor', 'Marque as obras na tabela, escolha a categoria e escreva o valor aqui. O botão Aplicar em Lote muda todas as marcadas.')]]),
            ['Mudar as cartas', abrir('#painelCartas', 'Aqui você muda quantas cartas tem de cada uma. Mexa em várias e salve tudo de uma vez.')],
            ['O que falta comprar?', abrir('#painelFaltantes', 'Aqui estão os números que faltam em cada coleção.')],
            ['O que precisa de conserto?', abrir('#painelQualidade', 'Aqui aparecem os cadastros com dados estranhos ou incompletos.')],
            ['Excluí sem querer!', abrir('#painelLixeira', 'Calma! As obras excluídas ficam aqui e podem ser restauradas.')],
            ['Fazer um backup', () => mostrar('button[onclick*="json"]', 'Este botão baixa uma cópia completa do acervo. O CSV ao lado abre no Excel.')]
        ] : noAcervo ? [
            ['Como eu busco?', () => {
                mostrar('#searchInput', (noFichario ? 'Escreva aqui o nome da carta, a coleção ou o número.' : 'Escreva aqui o título, o estilo ou a edição.') + ' Nem precisa de acento!' + (document.querySelector('#formatFilters button') ? ' Os botões logo abaixo filtram por formato.' : ''),
                    [['Quero buscar', () => { calar(); document.getElementById('searchInput').focus(); }], VOLTAR]);
            }],
            ...(noFichario ? [
                ['O que são as salas?', () => mostrar('#salas', 'Cada sala é um jogo. Clique em uma para ver só as cartas dele e escolher a coleção.')],
                ['Como vejo uma carta?', () => mostrar('.fichario', 'Clique em uma carta para tirá-la do bolso e ver o verso. As apagadas são as que ainda faltam.')]
            ] : document.querySelector('#salas button') ? [tema() === 'biblioteca' ? ['O que são os setores?', () => mostrar('#salas', 'Cada setor junta os livros de um estilo literário. Clique em um para entrar.')] : ['O que são as salas?', () => mostrar('#salas', 'Cada sala junta as obras de um tema. Clique em uma para entrar.')]] : []),
            ...(noFichario ? [] : tema() === 'discoteca' ? [['Como vejo um disco?', () => mostrar('.movel', 'Clique em um disco para tirá-lo da jukebox. Aberto, ele gira e mostra o verso.')]] : [['Como vejo uma obra?', () => mostrar('.movel', 'Clique em uma obra para tirá-la da estante. Nas coleções, aparece um álbum com a capa de cada número.')]]),
            ['Me surpreenda', () => { calar(); surpreender(); }]
        ] : [
            ['Que porta eu escolho?', () => mostrar('main .grid', 'Na Biblioteca ficam os livros. Na Banca, os quadrinhos. Na Locadora, os filmes e os videogames. No TCG, as cartas de Pokémon, Magic e Lorcana. E na Discoteca, os LPs e CDs.')],
            ['Quem é você?', () => falar('Sou um berne, ué! O mascote do Berne. Moro nesta coleção e só devoro histórias.', [VOLTAR])]
        ];
        falar(falas().menu, [...ajuda, ['Conte uma curiosidade', curiosidade], ['Esconder o Berninho', esconder]]);
    }

    function pintarCorpo() {
        const escondido = raiz.classList.contains('berninho-escondido');
        corpo.setAttribute('aria-label', escondido ? 'Chamar o Berninho' : 'Berninho: pedir ajuda');
        corpo.title = corpo.getAttribute('aria-label');
    }
    function esconder() {
        calar();
        if (quadros) quadros.cancel();
        despertando = false;
        raiz.classList.add('berninho-escondido');
        lembrar('berninhoEscondido', '1');
        pintarCorpo();
    }

    corpo.addEventListener('click', () => {
        if (raiz.classList.contains('berninho-escondido')) {
            raiz.classList.remove('berninho-escondido');
            lembrar('berninhoEscondido', '');
            pintarCorpo();
            menu();
        } else if (balao.hidden) menu(); else calar();
    });
    ['mouseenter', 'focus'].forEach(evento => corpo.addEventListener(evento, () => { if (dormindo) { animar('parado'); acordar(); } }));
    raiz.querySelector('.berninho-fechar').addEventListener('click', calar);
    raiz.addEventListener('keydown', e => { if (e.key === 'Escape' && !balao.hidden) calar(); });

    // Na entrada, ele veste a roupa da porta em que o visitante está
    document.querySelectorAll('.porta').forEach(porta => ['mouseenter', 'focus'].forEach(evento => porta.addEventListener(evento, () => {
        temas.forEach(t => raiz.classList.toggle('tema-' + t, t === temaDe(porta)));
    })));

    const quieto = () => raiz.classList.contains('berninho-escondido');
    let vazio = false;
    avisarSemResultado = (semNada, emBreve) => {
        if (emBreve) { if (!vazio && !quieto()) falar('Ainda estou arrumando estas prateleiras. Volte logo, que vem coisa boa!', [VOLTAR]); }
        else if (semNada && !vazio && !quieto()) falar(falas().vazio, [['Limpar a busca', () => {
            document.getElementById('searchInput').value = '';
            calar();
            entrarNaSala('');
        }], VOLTAR]);
        else if (!semNada && vazio && !quieto()) calar();
        vazio = semNada;
    };

    // No celular ele encolhe enquanto a estante passa por trás dele. No fichário, também as salas e os filtros
    const movel = document.getElementById('fichario') || document.querySelector('.movel');
    const pintarDiscreto = () => raiz.classList.toggle('berninho-discreto', movelAtras && balao.hidden);
    let movelAtras = false;
    // Vale o último aviso: ao abrir o fichário, o navegador pode entregar "fora" e "dentro" juntos
    if (movel) new IntersectionObserver(avisos => { movelAtras = avisos.at(-1).isIntersecting; pintarDiscreto(); }, { root: document, rootMargin: '-85% 0px 0px 0px' }).observe(movel);
    new MutationObserver(pintarDiscreto).observe(balao, { attributes: true, attributeFilter: ['hidden'] });

    // Ao chegar em um ambiente diferente do anterior, comenta uma vez por visita
    function comentarTroca() {
        const anterior = sessionStorage.getItem('berninhoAmbiente');
        sessionStorage.setItem('berninhoAmbiente', tema());
        if (!anterior || anterior === tema() || sessionStorage.getItem('berninhoTrocou')) return;
        sessionStorage.setItem('berninhoTrocou', '1');
        falar(falas().chegada, [VOLTAR], 'festa');
    }

    let visto = '';
    try { visto = localStorage.getItem('berninhoVisto'); if (localStorage.getItem('berninhoEscondido')) raiz.classList.add('berninho-escondido'); } catch (e) { /* sem armazenamento: trata como primeira visita */ }
    if (!quieto()) animar('parado');
    pintarCorpo();
    acordar();
    // Só puxa conversa sozinho na primeira visita; depois espera ser chamado
    setTimeout(() => {
        if (quieto() || !balao.hidden || document.querySelector('#modalDetalhes:not(.hidden)')) return;
        if (visto) { if (noAcervo || noPainel) comentarTroca(); return; }
        if (noAcervo || noPainel) sessionStorage.setItem('berninhoAmbiente', tema());
        lembrar('berninhoVisto', '1');
        falar(falas().ola, [['Quero ajuda', () => menu()], ['Agora não', calar]]);
    }, 1800);
})();
