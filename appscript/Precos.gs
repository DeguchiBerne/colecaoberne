// Preços das cartas (aba "cartas"): menor preço à venda na LigaPokemon e na LigaMagic.
// O painel anota o pedido na fila; quem consulta os sites é o computador (ferramentas/atualizar-precos.js), porque a Liga recusa os servidores do Google.
// A coluna LIGA diz onde está cada carta: site/id da edição/sigla/número, como "pk/773/CRI/1". Sem ela, o VALOR não é tocado.

function estadoPrecos() {
  return JSON.parse(PropertiesService.getScriptProperties().getProperty("PRECOS") || "null") || { fila: [], total: 0 };
}

function andamentoPrecos() {
  var estado = estadoPrecos();
  return { fila: estado.fila, total: estado.total, fim: estado.fim || "" };
}

function colunasDePreco(ss) {
  var sheet = ss.getSheetByName("cartas");
  if (!sheet) throw new Error("A aba \"cartas\" não existe.");
  var valores = sheet.getDataRange().getValues();
  var mapa = mapearColunas(valores[0]);
  if (mapa["liga"] === undefined || mapa["valor"] === undefined) throw new Error("Faltam as colunas LIGA e VALOR na aba \"cartas\".");
  return { sheet: sheet, valores: valores, mapa: mapa };
}

// "pk/773/CRI/001" => { edicao: "pk/773/CRI", numero: "1" }
function lerCodigoLiga(codigo) {
  var partes = /^((?:pk|mg)\/\d+\/[^\/]+)\/0*(\S+)$/.exec(String(codigo).trim());
  return partes && { edicao: partes[1], numero: partes[2] };
}

// Põe na fila as edições do jogo e da coleção pedidos (vazios = todas), sem repetir as que já esperam
function pedirPrecos(dados, ss) {
  var c = colunasDePreco(ss), antes = estadoPrecos();
  var fila = antes.fila.slice(), novas = 0;
  c.valores.slice(1).forEach(function(linha) {
    var codigo = lerCodigoLiga(linha[c.mapa["liga"]]);
    if (!codigo || (dados.jogo && linha[c.mapa["jogo"]] !== dados.jogo) || (dados.colecao && linha[c.mapa["colecao"]] !== dados.colecao)) return;
    if (fila.indexOf(codigo.edicao) < 0) { fila.push(codigo.edicao); novas++; }
  });
  if (!fila.length) return { sucesso: false, erro: "Nenhuma dessas cartas tem código na coluna LIGA." };
  PropertiesService.getScriptProperties().setProperty("PRECOS", JSON.stringify({ fila: fila, total: (antes.fila.length ? antes.total : 0) + novas }));
  return { sucesso: true, andamento: andamentoPrecos() };
}

// Preços de uma edição, vindos do computador: { número da carta: preço } (0 = ninguém vendendo). Tira a edição da fila.
function gravarPrecos(dados, ss) {
  var c = colunasDePreco(ss), coluna = c.mapa["valor"], precos = dados.precos || {};
  var valido = Object.keys(precos).every(function(n) { return typeof precos[n] === "number" && precos[n] >= 0; });
  if (!valido || !Object.keys(precos).length) return { sucesso: false, erro: "Preços inválidos. Nada foi alterado." };
  var gravadas = 0;
  var novos = c.valores.slice(1).map(function(linha) {
    var codigo = lerCodigoLiga(linha[c.mapa["liga"]]);
    // Número que sumiu da página mantém o preço que tinha
    if (!codigo || codigo.edicao !== dados.edicao || !(codigo.numero in precos)) return [linha[coluna]];
    gravadas++;
    return [precos[codigo.numero] || ""];
  });
  if (gravadas) c.sheet.getRange(2, coluna + 1, novos.length, 1).setValues(novos);

  var estado = estadoPrecos();
  estado.fila = estado.fila.filter(function(e) { return e !== dados.edicao; });
  if (!estado.fila.length) estado.fim = new Date().toISOString();
  PropertiesService.getScriptProperties().setProperty("PRECOS", JSON.stringify(estado));
  return { sucesso: true, gravadas: gravadas, andamento: andamentoPrecos() };
}
