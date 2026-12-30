// Obras de frente em três dimensões (frente, lado e topo). As da locadora e da discoteca, abertas, também giram e mostram o verso.
// O desenho de cada forma está em temas.css (.fita). Depende de common.js.
const FUNDURA = { vhs: 25, dvd: 14, bluray: 13, snes: 26, gameboy: 22, lp: 4, cd: 10 }; // na escala da estante. Fora da lista (carta do fichário): 1

const medidasFita = (item, { largura, altura }, escala, fundura = FUNDURA[formaDe(item.formato)] ?? 1) =>
    [['--l', largura], ['--a', altura], ['--p', fundura]].map(([nome, v]) => [nome, Math.round(v * escala) + 'px']);

// frente: html da capa, que cobre a frente inteira da caixa. Sem foto do verso, ele é a própria capa escurecida com os dados.
function htmlFita(item, frente, comVerso, classe = 'forma-' + formaDe(item.formato)) {
    const verso = comVerso && fotoDa(item.codigo, item.titulo, 'verso');
    const ficha = [item.edicao, item.ano].filter(Boolean).map(esc).join(' · ');
    const costas = verso
        ? `<img src="${esc(verso)}" alt="Verso de ${esc(item.titulo)}">`
        : `<span class="fita-ficha" style="${esc(/^http/.test(item.capa) ? `background-image:linear-gradient(rgba(10,8,20,.78),rgba(10,8,20,.78)),url("${item.capa}")` : '')}"><b>${esc(item.titulo)}</b>${ficha && `<span>${ficha}</span>`}<small>${esc(item.formato)}</small></span>`;
    return `<span class="fita ${classe}"><span class="fita-corpo">
        <span class="fita-face fita-frente">${frente}</span>
        <span class="fita-face fita-esquerda"><span>${esc(item.titulo)}</span></span><span class="fita-face fita-topo"></span>
        ${comVerso ? `<span class="fita-face fita-verso">${costas}</span><span class="fita-face fita-direita"></span><span class="fita-face fita-base"></span>` : ''}
    </span></span>`;
}

// Obra aberta: arrastar para os lados gira; clicar na peça ou no botão vira frente e verso. Com imagem "#fita" (capas.json), o cartucho aparece embaixo da caixa.
function montarFita(area, item, tamanho, frente) {
    const url = fotoDa(item.codigo, item.titulo, 'verso'), cartucho = fotoDa(item.codigo, item.titulo, 'fita');
    area.innerHTML = `<div class="fita-palco">${htmlFita(item, frente, true)}</div>
        <button type="button" class="botao fita-virar"></button>
        ${cartucho && `<img class="fita-cartucho" src="${esc(cartucho)}" alt="Cartucho de ${esc(item.titulo)}">`}`;
    area.dataset.verso = url;
    const semVerso = !url && ['lp', 'cd'].includes(formaDe(item.formato)); // disco sem foto da contracapa só gira arrastando
    const fita = area.querySelector('.fita'), botao = area.querySelector('.fita-virar');
    const carta = area.closest('.carta-aberta');
    const alturaMaxima = carta ? 340 : Math.min(340, Math.max(150, innerHeight - 180)); // celular deitado: a caixa e o botão cabem na tela
    const escala = Math.min(Math.min(innerWidth * 0.62, 270) / tamanho.largura, alturaMaxima / tamanho.altura);
    medidasFita(item, tamanho, escala).forEach(([nome, v]) => fita.style.setProperty(nome, v));

    let giro = 25, inicio = null, arrastou = false;
    const noVerso = () => Math.cos(giro * Math.PI / 180) < 0;
    const girar = graus => {
        giro = graus;
        fita.style.setProperty('--giro', giro + 'deg');
        botao.textContent = noVerso() ? 'Ver a frente' : 'Ver o verso';
        area.querySelector(':scope > span')?.remove();
        area.insertAdjacentHTML('afterbegin', seloCapa(noVerso() && url || item.capa)); // diz de quem é a foto do lado à vista
    };
    const virar = () => girar(Math.round((giro - 25) / 180) * 180 + 205);
    botao.addEventListener('click', virar);
    if (semVerso) botao.remove();
    fita.addEventListener('pointerdown', e => {
        inicio = { x: e.clientX, giro };
        arrastou = false;
        fita.setPointerCapture(e.pointerId);
    });
    fita.addEventListener('pointermove', e => {
        if (!inicio) return;
        const dx = e.clientX - inicio.x;
        if (!arrastou && Math.abs(dx) < 6) return;
        arrastou = true;
        fita.classList.add('fita-girando');
        girar(inicio.giro + dx * 0.7);
    });
    const soltar = e => {
        if (inicio && !arrastou && !semVerso && e.type === 'pointerup') virar();
        inicio = null;
        fita.classList.remove('fita-girando');
    };
    fita.addEventListener('pointerup', soltar);
    fita.addEventListener('pointercancel', soltar);
    fita.addEventListener('dragstart', e => e.preventDefault());
    girar(25);
}
