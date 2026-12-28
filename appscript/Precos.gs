// Preços das cartas (aba "cartas"): menor preço à venda na LigaPokemon e na LigaMagic, quando o painel pede.
// A coluna LIGA diz onde está cada carta: site/id da edição/sigla/número, como "pk/773/CRI/1". Sem ela, o VALOR não é tocado.
// Os sites pedem 6 minutos entre as consultas (robots.txt), por isso um gatilho lê uma edição de cada site a cada 10.
var LIGAS = { pk: "https://www.ligapokemon.com.br", mg: "https://www.ligamagic.com.br" };

// Rode uma vez no editor: o Google pede a permissão de abrir outros sites e criar o gatilho.
function autorizarPrecos() {
  ScriptApp.getProjectTriggers();
  UrlFetchApp.fetch(LIGAS.pk + "/robots.txt", { muteHttpExceptions: true });
}

function andamentoPrecos() {
  var estado = JSON.parse(PropertiesService.getScriptProperties().getProperty("PRECOS") || "null") || { fila: [], total: 0 };
  return { faltam: estado.fila.length, total: estado.total, fim: estado.fim || "", erros: estado.erros || [] };
}

function colunasDePreco(sheet) {
  var valores = sheet.getDataRange().getValues();
  var mapa = mapearColunas(valores[0]);
  if (mapa["liga"] === undefined || mapa["valor"] === undefined) throw new Error("Faltam as colunas LIGA e VALOR na aba \"cartas\".");
  return { valores: valores, mapa: mapa };
}

// "pk/773/CRI/001" => { edicao: "pk/773/CRI", numero: "1" }
function lerCodigoLiga(codigo) {
  var partes = /^((?:pk|mg)\/\d+\/[^\/]+)\/0*(\S+)$/.exec(String(codigo).trim());
  return partes && { edicao: partes[1], numero: partes[2] };
}

// Põe na fila as edições do jogo e da coleção pedidos (vazios = todas), sem repetir as que já esperam
function pedirPrecos(dados, ss) {
  var sheet = ss.getSheetByName("cartas");
  if (!sheet) return { sucesso: false, erro: "A aba \"cartas\" não existe." };
  var c = colunasDePreco(sheet), props = PropertiesService.getScriptProperties();
  var antes = JSON.parse(props.getProperty("PRECOS") || "null") || { fila: [] };
  var continua = antes.fila.length > 0;
  var fila = antes.fila.slice(), novas = 0;
  c.valores.slice(1).forEach(function(linha) {
    var codigo = lerCodigoLiga(linha[c.mapa["liga"]]);
    if (!codigo || (dados.jogo && linha[c.mapa["jogo"]] !== dados.jogo) || (dados.colecao && linha[c.mapa["colecao"]] !== dados.colecao)) return;
    if (fila.indexOf(codigo.edicao) < 0) { fila.push(codigo.edicao); novas++; }
  });
  if (!fila.length) return { sucesso: false, erro: "Nenhuma dessas cartas tem código na coluna LIGA." };

  var gatilhos = ScriptApp.getProjectTriggers().filter(function(g) { return g.getHandlerFunction() === "atualizarPrecos"; });
  if (!gatilhos.length) ScriptApp.newTrigger("atualizarPrecos").timeBased().everyMinutes(10).create();
  props.setProperty("PRECOS", JSON.stringify({ fila: fila, total: (continua ? antes.total : 0) + novas, erros: continua ? antes.erros : [] }));
  return { sucesso: true, andamento: andamentoPrecos() };
}

// Gatilho: uma edição de cada site por vez. Quando a fila acaba, ele se apaga.
function atualizarPrecos() {
  var trava = LockService.getScriptLock(), props = PropertiesService.getScriptProperties();
  var ler = function() { return JSON.parse(props.getProperty("PRECOS") || "null") || { fila: [], total: 0 }; };
  var fila = ler().fila;
  Object.keys(LIGAS).forEach(function(site) {
    var edicao = fila.filter(function(e) { return e.indexOf(site + "/") === 0; })[0];
    if (!edicao) return;
    var precos = null, erro = "";
    try { precos = buscarPrecos(edicao); } catch (e) { erro = e.message; }

    trava.waitLock(30000);
    try {
      if (precos) gravarPrecos(edicao, precos);
      var estado = ler(); // o painel pode ter posto mais edições na fila durante a consulta
      // O site recusou: não insiste, tira da fila tudo o que é dele
      estado.fila = estado.fila.filter(function(e) { return precos ? e !== edicao : e.indexOf(site + "/") !== 0; });
      if (erro) estado.erros = (estado.erros || []).concat(erro);
      if (!estado.fila.length) estado.fim = new Date().toISOString();
      props.setProperty("PRECOS", JSON.stringify(estado));
      SpreadsheetApp.flush();
    } finally {
      trava.releaseLock();
    }
  });

  trava.waitLock(30000);
  try {
    if (!ler().fila.length) ScriptApp.getProjectTriggers().forEach(function(g) {
      if (g.getHandlerFunction() === "atualizarPrecos") ScriptApp.deleteTrigger(g);
    });
  } finally {
    trava.releaseLock();
  }
}

// { número da carta: menor preço } de uma edição
function buscarPrecos(edicao) {
  var p = edicao.split("/");
  var resposta = UrlFetchApp.fetch(LIGAS[p[0]] + "/?view=cards/search&card=" + encodeURIComponent("edid=" + p[1] + " ed=" + p[2]), { muteHttpExceptions: true });
  var cartas = resposta.getResponseCode() === 200 ? lerCartasDaLiga(resposta.getContentText()) : null;
  if (!cartas || !cartas.length) throw new Error((p[0] === "pk" ? "LigaPokemon" : "LigaMagic") + " não respondeu à consulta (" + resposta.getResponseCode() + ").");
  var precos = {};
  cartas.forEach(function(c) { precos[String(c.sN).replace(/^0+/, "")] = Number(c.p1a) || ""; }); // sem ninguém vendendo: fica em branco
  return precos;
}

// A página traz a lista em "var cardsjson = [...]": acha o fim contando colchetes fora dos textos
function lerCartasDaLiga(html) {
  var marca = "var cardsjson = ", inicio = html.indexOf(marca);
  if (inicio < 0) return null;
  inicio += marca.length;
  for (var i = inicio, abertos = 0, texto = false; i < html.length; i++) {
    var c = html[i];
    if (texto) {
      if (c === "\\") i++; else if (c === "\"") texto = false;
    } else if (c === "\"") texto = true;
    else if (c === "[") abertos++;
    else if (c === "]" && !--abertos) return JSON.parse(html.slice(inicio, i + 1));
  }
  return null;
}

function gravarPrecos(edicao, precos) {
  var sheet = SpreadsheetApp.getActiveSpreadsheet().getSheetByName("cartas");
  var c = colunasDePreco(sheet), coluna = c.mapa["valor"];
  var novos = c.valores.slice(1).map(function(linha) {
    var codigo = lerCodigoLiga(linha[c.mapa["liga"]]);
    // Número que sumiu da página mantém o preço que tinha
    return [codigo && codigo.edicao === edicao && codigo.numero in precos ? precos[codigo.numero] : linha[coluna]];
  });
  sheet.getRange(2, coluna + 1, novos.length, 1).setValues(novos);
}
