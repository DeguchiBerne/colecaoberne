// Filmes e jogos da locadora em três dimensões: na estante (frente, lado e topo) e na obra aberta, que gira e mostra o verso.
// O desenho de cada forma está em temas.css (.fita). Depende de common.js.
const FUNDURA = { vhs: 25, dvd: 14, bluray: 13, snes: 26, gameboy: 22 }; // na escala da estante

const medidasFita = (item, { largura, altura }, escala) =>
    [['--l', largura], ['--a', altura], ['--p', FUNDURA[formaDe(item.formato)]]].map(([nome, v]) => [nome, Math.round(v * escala) + 'px']);

// frente: html da capa, que cobre a frente inteira da caixa. Sem foto do verso, ele é a própria capa escurecida com os dados.
function htmlFita(item, frente, comVerso) {
    const verso = comVerso && fotoDa(item.codigo, item.titulo, 'verso');
    const ficha = [item.edicao, item.ano].filter(Boolean).map(esc).join(' · ');
    const costas = verso
        ? `<img src="${esc(verso)}" alt="Verso de ${esc(item.titulo)}">`
        : `<span class="fita-ficha" style="${esc(/^http/.test(item.capa) ? `background-image:linear-gradient(rgba(10,8,20,.78),rgba(10,8,20,.78)),url("${item.capa}")` : '')}"><b>${esc(item.titulo)}</b>${ficha && `<span>${ficha}</span>`}<small>${esc(item.formato)}</small></span>`;
    return `<span class="fita forma-${formaDe(item.formato)}"><span class="fita-corpo">
        <span class="fita-face fita-frente">${frente}</span>
        <span class="fita-face fita-esquerda"><span>${esc(item.titulo)}</span></span><span class="fita-face fita-topo"></span>
        ${comVerso ? `<span class="fita-face fita-verso">${costas}</span><span class="fita-face fita-direita"></span><span class="fita-face fita-base"></span>` : ''}
    </span></span>`;
}

// Obra aberta: arrastar para os lados gira; clicar na peça ou no botão vira frente e verso
function montarFita(area, item, tamanho, frente) {
    const url = fotoDa(item.codigo, item.titulo, 'verso');
    area.innerHTML = `${seloCapa(item.capa)}<div class="fita-palco">${htmlFita(item, frente, true)}</div>
        <button type="button" class="botao fita-virar"></button>`;
    area.dataset.verso = url;
    const fita = area.querySelector('.fita'), botao = area.querySelector('.fita-virar');
    const escala = Math.min(Math.min(innerWidth * 0.62, 270) / tamanho.largura, 340 / tamanho.altura);
    medidasFita(item, tamanho, escala).forEach(([nome, v]) => fita.style.setProperty(nome, v));

    let giro = 25, inicio = null, arrastou = false;
    const noVerso = () => Math.cos(giro * Math.PI / 180) < 0;
    const girar = graus => {
        giro = graus;
        fita.style.setProperty('--giro', giro + 'deg');
        botao.textContent = noVerso() ? 'Ver a frente' : 'Ver o verso';
        const selo = area.firstElementChild;
        if (selo !== fita.parentElement) selo.style.visibility = noVerso() ? 'hidden' : ''; // o selo fala da foto da frente
    };
    const virar = () => girar(Math.round((giro - 25) / 180) * 180 + 205);
    botao.addEventListener('click', virar);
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
        if (inicio && !arrastou && e.type === 'pointerup') virar();
        inicio = null;
        fita.classList.remove('fita-girando');
    };
    fita.addEventListener('pointerup', soltar);
    fita.addEventListener('pointercancel', soltar);
    fita.addEventListener('dragstart', e => e.preventDefault());
    girar(25);
}
