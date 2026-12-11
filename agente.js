/* 🗓 Agente SS — favorito que roda dentro do SISCOM.
   O painel monta o favorito trocando __AGSS_URL__ e __AGSS_KEY__ (nada disso vai para o GitHub).
   Só comentários de bloco e ponto e vírgula no fim das linhas: o código vira uma linha só no favorito. */
(function () {
  var W = window, D = document;
  var URL_API = '__AGSS_URL__', CHAVE = '__AGSS_KEY__', VERSAO = 'agente v3 (11/12)';
  var LS_ROTA = '__agss_rota', LS_LOG = '__agss_log', LS_CFG = '__agss_cfg';
  var RE_SS = /\d{1,2}\/\d{2}-\d{3,}-\d{1,3}/, RE_SS_G = /\d{1,2}\/\d{2}-\d{3,}-\d{1,3}/g;

  if (W.__agss) { W.__agss.mostrar(); return; }

  /* ---------- armazenamento ---------- */
  function lsGet(k, padrao) { try { var v = W.localStorage.getItem(k); return v == null ? padrao : JSON.parse(v); } catch (e) { return padrao; } }
  function lsSet(k, v) { try { W.localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} }
  var cfg = lsGet(LS_CFG, {});
  cfg.min = +cfg.min || 1;
  cfg.contagem = cfg.contagem == null ? 15 : +cfg.contagem;
  cfg.autoConfirmar = cfg.autoConfirmar !== false;

  /* ---------- relógio que não dorme em aba de fundo (Worker) ---------- */
  var worker = null, esperas = {}, seq = 0;
  try {
    worker = new W.Worker(W.URL.createObjectURL(new W.Blob(['onmessage=function(e){setTimeout(function(){postMessage(e.data.id)},e.data.ms)}'], { type: 'text/javascript' })));
    worker.onmessage = function (e) { var f = esperas[e.data]; delete esperas[e.data]; if (f) f(); };
  } catch (e) { worker = null; }
  function dormir(ms) {
    return new Promise(function (ok) {
      if (!worker) return setTimeout(ok, ms);
      var id = ++seq; esperas[id] = ok; worker.postMessage({ id: id, ms: ms });
    });
  }
  async function esperar(fn, ms) {
    var fim = Date.now() + ms;
    while (Date.now() < fim) {
      var r = null;
      try { r = fn(); } catch (e) { r = null; }
      if (r) return r;
      await dormir(250);
    }
    return null;
  }

  /* ---------- API do espelho ---------- */
  function api(acao, dados) {
    var corpo = { a: acao, k: CHAVE };
    for (var k in dados) if (dados.hasOwnProperty(k)) corpo[k] = dados[k];
    if (W.__AGSS_MOCK) return Promise.resolve(W.__AGSS_MOCK(corpo));
    return W.fetch(URL_API, { method: 'POST', body: JSON.stringify(corpo), credentials: 'omit', cache: 'no-store', redirect: 'follow' })
      .then(function (r) { return r.text(); })
      .then(function (t) { var j; try { j = JSON.parse(t); } catch (e) { throw new Error('resposta estranha do espelho'); } if (!j.ok) throw new Error(j.erro || 'erro no espelho'); return j; });
  }

  /* ---------- tela ---------- */
  function txt(el) { return (el && (el.innerText || el.textContent) || '').replace(/\s+/g, ' ').trim(); }
  function visivel(el) {
    if (!el || !el.getClientRects || !el.getClientRects().length) return false;
    var s = W.getComputedStyle(el);
    return s.visibility !== 'hidden' && s.display !== 'none';
  }
  function dentroDaCaixa(el) { while (el) { if (el.id === 'agss_caixa') return true; el = el.parentNode; } return false; }
  function botoes(re) {
    return [].filter.call(D.querySelectorAll('button,a.btn,[role=button]'), function (b) {
      return visivel(b) && !dentroDaCaixa(b) && re.test(txt(b) || b.getAttribute('title') || '');
    });
  }
  function campoCodigo() {
    var cands = [].filter.call(D.querySelectorAll('label,span,div,td,b,p'), function (el) {
      return !el.children.length && visivel(el) && /^\*?\s*C[óo]digo[\s\-–]*SS\s*:?\s*\*?$/i.test(txt(el));
    });
    for (var i = 0; i < cands.length; i++) {
      var a = cands[i];
      for (var n = 0; n < 5 && a; n++, a = a.parentNode) {
        var ins = [].filter.call(a.querySelectorAll ? a.querySelectorAll('input[type=text],input:not([type])') : [], function (x) {
          return visivel(x) && (cands[i].compareDocumentPosition(x) & 4);
        });
        if (ins.length) return ins[0];
      }
    }
    return null;
  }
  function naTelaRegistrar() { return !!(campoCodigo() && botoes(/limpar\s*c[óo]digo/i).length); }
  function rotulo(id) {
    var dd = D.querySelector('p-dropdown#' + id + ' .ui-dropdown-label, p-dropdown#' + id + ' .p-dropdown-label, #' + id + ' .ui-dropdown-label');
    var t = txt(dd);
    if (!t || /^selecione$/i.test(t)) {
      var s = D.querySelector('select[name=' + id + ']');
      if (s && s.selectedIndex > 0) t = txt(s.options[s.selectedIndex]);
    }
    return /^selecione$/i.test(t) ? '' : t;
  }
  function valorDe(sel) { var e = D.querySelector(sel); return e ? String(e.value || '').trim() : ''; }
  function retrato() {
    return {
      localidade: rotulo('localidades'), bairro: rotulo('bairros'), logradouro: rotulo('logradouros'),
      area: rotulo('areaProcessos'), macro: rotulo('servicosMacros'), via: rotulo('viaDosContatos'),
      referencia: valorDe('#referenciaParaLocalizacao').slice(0, 120),
      informacoes: valorDe('#informacoesSolicitante').slice(0, 160)
    };
  }
  function mensagensTela() {
    return [].filter.call(D.querySelectorAll('.ui-growl-message,.ui-growl-item,.ui-toast-message,.p-toast-message,.ui-messages,.ui-message,.alert,.swal2-popup,.toast'), function (e) {
      return visivel(e) && !dentroDaCaixa(e);
    }).map(txt).filter(String);
  }
  function dialogoAberto() {
    var d = [].filter.call(D.querySelectorAll('.ui-dialog,.ui-confirmdialog,.p-dialog,.modal.show,.swal2-popup'), function (e) { return visivel(e) && !dentroDaCaixa(e); });
    return d[d.length - 1] || null;
  }
  function digitos(s) { return String(s || '').replace(/\D/g, ''); }
  function ssDeDigitos(d) { var m = /^(\d{2})(\d{2})(\d{6})(\d{2})$/.exec(d); return m ? m[1] + '/' + m[2] + '-' + m[3] + '-' + m[4] : ''; }

  function evento(el, tipo, tecla) {
    var ev, v = el.ownerDocument.defaultView;
    try {
      ev = tecla ? new v.KeyboardEvent(tipo, { key: tecla, bubbles: true, cancelable: true }) : new v.Event(tipo, { bubbles: true, cancelable: true });
    } catch (e) { ev = D.createEvent('HTMLEvents'); ev.initEvent(tipo, true, true); }
    el.dispatchEvent(ev);
  }
  function porValor(el, v) {
    var set = Object.getOwnPropertyDescriptor(el.ownerDocument.defaultView.HTMLInputElement.prototype, 'value').set;
    set.call(el, v);
  }
  function digitarDireto(el, v) {
    try { el.focus(); } catch (e) {}
    porValor(el, v); evento(el, 'input'); evento(el, 'change');
  }
  async function digitarTecla(el, v) {
    try { el.focus(); } catch (e) {}
    porValor(el, ''); evento(el, 'input');
    for (var i = 0; i < v.length; i++) {
      var c = v.charAt(i);
      evento(el, 'keydown', c); evento(el, 'keypress', c);
      porValor(el, (el.value || '') + c); evento(el, 'input');
      evento(el, 'keyup', c);
      await dormir(40);
    }
    evento(el, 'change');
  }
  async function preencherCodigo(el, ss) {
    var alvo = digitos(ss);
    digitarDireto(el, ss); await dormir(300);
    if (digitos(el.value) === alvo) return true;
    await digitarTecla(el, alvo); await dormir(300);
    if (digitos(el.value) === alvo) return true;
    await digitarTecla(el, ss); await dormir(300);
    return digitos(el.value) === alvo;
  }
  function botaoLupa(input) {
    var a = input.parentNode;
    for (var n = 0; n < 5 && a; n++, a = a.parentNode) {
      if (a.querySelectorAll('input[type=text]').length > 3) break;
      var bs = [].filter.call(a.querySelectorAll('button'), function (b) {
        return visivel(b) && !/limpar|exclus|salvar/i.test(txt(b)) && (input.compareDocumentPosition(b) & 4);
      });
      if (bs.length) return bs[0];
    }
    return null;
  }

  /* navegação dentro do SISCOM sem recarregar (o favorito continua vivo) */
  function ir(caminho) {
    if (W.__AGSS_MOCK_IR) return W.__AGSS_MOCK_IR(caminho);
    W.history.pushState({}, '', caminho); W.dispatchEvent(new PopStateEvent('popstate', { state: {} }));
  }
  function aprenderRota() {
    if (!naTelaRegistrar()) return;
    var r = W.location.pathname.replace(/\/\d{10,}(\/.*)?$/, '');
    if (r && r !== lsGet(LS_ROTA, '')) { lsSet(LS_ROTA, r); log('Aprendi o endereço da tela Registrar SS: ' + r); }
  }
  async function abrirRegistrar() {
    if (naTelaRegistrar()) return true;
    var rota = lsGet(LS_ROTA, '') || '/servico/solicitacaoServico';
    ir('/'); await dormir(900); ir(rota);
    return !!(await esperar(naTelaRegistrar, 20000));
  }
  function deslogado() { return !!D.querySelector('input[type=password]') && !campoCodigo(); }

  /* ---------- a descarga ---------- */
  async function descarga(t, ui) {
    var base = t['SS BASE'], passos = [];
    function passo(s) { passos.push(s); ui.etapa(s); }

    passo('Abrindo a tela Registrar SS');
    if (!(await abrirRegistrar())) {
      if (deslogado()) return { resultado: 'ADIADA', minutos: 15, resumo: 'SISCOM pediu login; tento de novo em 15 min', passos: passos };
      return { resultado: 'ERRO', resumo: 'Não achei a tela Registrar SS. Abra ela uma vez com o agente ligado para ele aprender o endereço.', passos: passos };
    }
    var cod = campoCodigo();
    if (cod.disabled || cod.readOnly || cod.value || rotulo('localidades') || rotulo('servicosMacros')) {
      passo('Tela com dados de antes: Limpar Tela Inteira');
      var lt = botoes(/limpar\s*tela/i)[0];
      if (!lt) return { resultado: 'ERRO', resumo: 'Tela ocupada e sem botão Limpar Tela Inteira', passos: passos };
      lt.click();
      await esperar(function () { var c = campoCodigo(); return c && !c.disabled && !c.readOnly && !c.value && !rotulo('localidades') && !rotulo('servicosMacros'); }, 8000);
      cod = campoCodigo();
      if (!cod || cod.disabled || cod.readOnly) return { resultado: 'ERRO', resumo: 'Campo Código-SS continua bloqueado', passos: passos };
      if (rotulo('localidades') || rotulo('servicosMacros')) return { resultado: 'ERRO', resumo: 'Limpar Tela Inteira não limpou a Localidade/Serviço', passos: passos };
    }

    passo('Digitando a SS base ' + base);
    if (!(await preencherCodigo(cod, base))) return { resultado: 'ERRO', resumo: 'O campo Código-SS não aceitou o número ' + base + ' (ficou "' + cod.value + '")', passos: passos };

    passo('Pesquisando (lupa)');
    var msgsAntes = mensagensTela().join(' | ');
    var lupa = botaoLupa(cod);
    if (lupa) lupa.click(); else { evento(cod, 'keydown', 'Enter'); evento(cod, 'keyup', 'Enter'); }
    var carregou = await esperar(function () {
      var m = mensagensTela().join(' | ');
      if (m && m !== msgsAntes && /n[ãa]o (foi )?encontrad|inexistente|inv[áa]lid|erro/i.test(m)) return { erro: m };
      return rotulo('localidades') && rotulo('servicosMacros') ? { ok: 1 } : null;
    }, 25000);
    if (!carregou) return { resultado: 'ERRO', resumo: 'Os dados da SS base não carregaram em 25 s', passos: passos };
    if (carregou.erro) return { resultado: 'ERRO', resumo: 'SISCOM: ' + carregou.erro, passos: passos };
    await dormir(1200);
    var r = retrato();
    passo('Dados carregados: ' + r.macro + ' · ' + r.localidade + ' · ' + r.logradouro);

    passo('Limpar Código-SS');
    var lc = botoes(/limpar\s*c[óo]digo/i)[0];
    if (!lc) return { resultado: 'ERRO', resumo: 'Botão Limpar Código-SS não encontrado', passos: passos, retrato: r };
    lc.click();
    var limpou = await esperar(function () { var c = campoCodigo(); return c && !c.value ? 1 : null; }, 8000);
    if (!limpou) return { resultado: 'ERRO', resumo: 'O Código-SS não ficou vazio depois de Limpar Código-SS', passos: passos, retrato: r };
    await dormir(600);
    if (!rotulo('localidades') || !rotulo('servicosMacros')) return { resultado: 'ERRO', resumo: 'Limpar Código-SS apagou os outros campos', passos: passos, retrato: r };

    if (t['MODO'] !== 'SALVAR') {
      passo('ENSAIO: parei antes do Salvar');
      return { resultado: 'ENSAIO_OK', resumo: 'Pronto para salvar: ' + r.macro + ' · ' + r.localidade, passos: passos, retrato: r, podeSalvar: true };
    }
    return await salvar(t, r, passos, ui);
  }

  async function salvar(t, r, passos, ui) {
    var base = t['SS BASE'];
    function passo(s) { passos.push(s); ui.etapa(s); }
    var antes = {}, m = (D.body.innerText || '').match(RE_SS_G) || [];
    m.forEach(function (s) { antes[s] = 1; });
    var caminhoAntes = W.location.pathname, msgsAntes = mensagensTela().join(' | '), confirmou = '';
    var bs = botoes(/^\s*salvar\s*$/i);
    if (!bs.length) return { resultado: 'ERRO', resumo: 'Botão Salvar não encontrado', passos: passos, retrato: r };
    passo('Clicando em Salvar');
    bs[bs.length - 1].click();
    var fim = await esperar(function () {
      var novos = ((D.body.innerText || '').match(RE_SS_G) || []).filter(function (s) { return !antes[s] && digitos(s) !== digitos(base); });
      if (novos.length) return { resultado: 'SALVO', ssGerada: novos[0] };
      var dlg = dialogoAberto();
      if (dlg) {
        var dt = txt(dlg);
        if (/sucesso/i.test(dt)) return { resultado: 'SALVO', ssGerada: '', resumo: 'SISCOM: ' + dt.slice(0, 200) + ' (número da SS nova não capturado)' };
        var sim = [].filter.call(dlg.querySelectorAll('button'), function (b) { return /^(sim|confirmar|ok)$/i.test(txt(b)); })[0];
        if (!confirmou && cfg.autoConfirmar && sim && /salvar|confirma|deseja|gravar/i.test(dt) && !/exclu|cancel|apagar/i.test(dt)) {
          confirmou = dt.slice(0, 200); sim.click(); return null;
        }
        if (!(confirmou && dt.indexOf(confirmou.slice(0, 40)) === 0)) return { resultado: 'CONFERIR', resumo: 'Apareceu uma janela que não sei responder: ' + dt.slice(0, 300) };
      }
      var c = campoCodigo();
      if (c && RE_SS.test(c.value) && digitos(c.value) !== digitos(base)) return { resultado: 'SALVO', ssGerada: (c.value.match(RE_SS) || [])[0] };
      if (W.location.pathname !== caminhoAntes) {
        var dg = (W.location.pathname.match(/\/(\d{12})(\/|$)/) || [])[1];
        if (dg && dg !== digitos(base)) return { resultado: 'SALVO', ssGerada: ssDeDigitos(dg) };
      }
      var msg = mensagensTela().join(' | ');
      if (msg && msg !== msgsAntes && /erro|obrigat|inv[áa]lid|n[ãa]o foi poss/i.test(msg)) return { resultado: 'ERRO', resumo: 'SISCOM: ' + msg.slice(0, 300) };
      return null;
    }, 40000);
    if (!fim) {
      var mm = mensagensTela().join(' | ');
      fim = /sucesso|salv[ao]|registrad/i.test(mm)
        ? { resultado: 'SALVO', ssGerada: '', resumo: 'SISCOM disse: ' + mm.slice(0, 200) + ' (número da SS nova não capturado)' }
        : { resultado: 'CONFERIR', resumo: 'Cliquei em Salvar e não vi confirmação em 40 s. Confira no SISCOM.' };
    }
    if (confirmou) passos.push('Confirmei a janela: ' + confirmou);
    passo(fim.resultado === 'SALVO' ? 'Salvo' + (fim.ssGerada ? ': ' + fim.ssGerada : '') : fim.resultado + ': ' + (fim.resumo || ''));
    fim.passos = passos; fim.retrato = r;
    if (!fim.resumo) fim.resumo = r.macro + ' · ' + r.localidade;
    return fim;
  }

  /* ---------- envio para a equipe pelo 📤 ---------- */
  function normal(s) { try { s = String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, ''); } catch (e) {} return String(s || '').toLowerCase(); }
  function nomesDe(equipe) {
    return String(equipe || '').split(/[,;\/+]| e /).map(function (n) { return normal(n).trim(); }).filter(function (n) { return n && n !== 'extra'; });
  }
  function bateDupla(texto, nomes) {
    var t = normal(texto);
    return nomes.some(function (n) { return t.indexOf(n) >= 0 || (n === 'edmar' && t.indexOf('edimar') >= 0); });
  }
  function ssDaTela() {
    if (W.__AGSS_SS_ATUAL) return W.__AGSS_SS_ATUAL;
    var dg = (W.location.pathname.match(/(\d{12})(?:\D*$)/) || [])[1];
    return dg ? ssDeDigitos(dg) : '';
  }
  function botoesEnvio() { var c = D.getElementById('__envSSeq'); return c ? [].slice.call(c.querySelectorAll('button')) : []; }
  function destacar(nomes) {
    var achou = 0;
    botoesEnvio().forEach(function (b) {
      if (bateDupla(txt(b), nomes)) { b.style.outline = '3px solid #22c55e'; b.style.outlineOffset = '2px'; b.setAttribute('data-agss', '1'); achou++; }
    });
    return achou;
  }

  /* clique numa dupla do 📤: avisa o espelho (com ou sem pedido do painel) */
  D.addEventListener('click', function (e) {
    var b = e.target && e.target.closest ? e.target.closest('button') : null;
    if (!b || !b.parentNode || b.parentNode.id !== '__envSSeq') return;
    var dupla = txt(b), ss = ssDaTela();
    if (!ss || /teste/i.test(dupla)) return;
    if (st.envio && st.envio.ss === ss) { st.envio.clicada = dupla; return; }
    api('registrarEnvio', { ss: ss, dupla: dupla }).then(function () { log('📤 ' + ss + ' → ' + dupla.replace(/^\W+/, '') + ' (registrado no painel)'); })
      .catch(function (er) { log('Não registrei o envio de ' + ss + ': ' + er.message); });
  }, true);

  async function rodarEnvio(t) {
    var ss = t['SS BASE'], nomes = nomesDe(t['EQUIPE']), equipe = t['EQUIPE'] || '';
    st.envio = { ss: ss, equipe: equipe, clicada: '', cancelar: false };
    ui.etapa('Abrindo a Consultar Dados de ' + ss);
    ir('/'); await dormir(800); ir('/servico/consultaDadosSolicitacaoServico/' + digitos(ss));
    var abriu = await esperar(function () {
      var t2 = D.body.innerText || '';
      return (/consultaDados/i.test(W.location.pathname) || W.__AGSS_MOCK_IR) && t2.indexOf(ss) >= 0 && /Endere[çc]o/i.test(t2);
    }, 25000);
    if (!abriu) { st.envio = null; return { resultado: deslogado() ? 'ADIADA' : 'ERRO', minutos: 10, resumo: 'A Consultar Dados de ' + ss + ' não abriu' }; }
    log('Envio: ' + ss + ' aberta. Clique no 📤 e em ' + equipe);
    avisar('Enviar SS ' + ss, 'Clique no 📤 Enviar SS e escolha ' + equipe);
    var fim = Date.now() + 10 * 6e4, destacou = false, avisouFalta = false;
    while (Date.now() < fim) {
      if (st.envio.cancelar) { st.envio = null; return { resultado: 'CANCELADO', resumo: 'cancelado por você' }; }
      if (st.envio.clicada) {
        var c = st.envio.clicada; st.envio = null;
        var certa = bateDupla(c, nomes);
        return { resultado: 'ENVIADO', equipeEnviada: c, resumo: 'Copiado para ' + c.replace(/^\W+/, '') + (certa ? '' : ' (diferente da escolhida no painel: ' + equipe + ')') };
      }
      if (botoesEnvio().length) {
        if (!destacou) {
          destacou = destacar(nomes) > 0;
          if (!destacou && !avisouFalta) { avisouFalta = true; log('A dupla de ' + equipe + ' não aparece no 📤 (confira o filtro HH / Serviço no rodapé dele)'); }
        }
      } else destacou = false;
      ui.etapa('Envio de ' + ss + ': clique no 📤 Enviar SS e em ' + equipe + (destacou ? ' (destacada em verde)' : ''));
      await dormir(400);
    }
    st.envio = null;
    return { resultado: 'CONFERIR', resumo: 'Não vi o clique na equipe no 📤 em 10 min' };
  }

  /* ---------- fila de baixa: PDFs do painel direto na aba Fila do 🧾 Baixa SISCOM ---------- */
  function painelFila() {
    var arq = D.querySelector('input[type=file][data-arq]');
    if (!arq) return null;
    var raiz = arq.closest('#__bx_painel') || arq.parentNode;
    var p1 = raiz.querySelector('[data-passo1]'), p2 = raiz.querySelector('[data-passo2]');
    return { arq: arq, livre: !!(p1 && visivel(p1)) && !(p2 && visivel(p2)), ocupada: !!(p2 && visivel(p2)) };
  }
  function lerFila() { return lsGet('filaBaixa_v2', null); }
  function estadoItem(it, u) {
    if (it.st === 'pulada') return 'PULADA';
    if (it.st === 'erro') return 'ERRO';
    if (it.baixada && (it.anexada || u.anexar === false)) return 'BAIXADA';
    if (it.st === 'parada') return 'CONFERIR';
    return '';
  }
  function base64Bytes(b64) {
    var s = W.atob(b64), a = new Uint8Array(s.length);
    for (var i = 0; i < s.length; i++) a[i] = s.charCodeAt(i);
    return a;
  }

  async function rodarFila(t) {
    var lista = String(t['LISTA'] || '').split(',').filter(String), id = t['ID'];
    st.fila = { n: lista.length, cancelar: false, carregada: false };
    log('Fila de baixa do painel: ' + lista.length + ' SS');
    avisar('Fila de baixa', lista.length + ' SS prontas: abra o 🧾 Baixa SISCOM na aba Fila');

    var limite = Date.now() + 30 * 6e4, pf = null;
    while (Date.now() < limite) {
      if (st.fila.cancelar) {
        await api('tirarDaFila', { lista: lista }).catch(function () {});
        return { resultado: 'CANCELADA', resumo: 'cancelada por você antes de começar', itens: [] };
      }
      pf = painelFila();
      if (pf && pf.livre) break;
      ui.etapa(pf && pf.ocupada ? 'A aba Fila do 🧾 já tem SS: termine ou clique em limpar a fila para eu pôr as ' + lista.length + ' novas' : 'Abra o 🧾 Baixa SISCOM e vá na aba Fila');
      pf = null;
      await dormir(1000);
    }
    if (!pf) return { resultado: 'CONFERIR', resumo: 'O 🧾 Baixa SISCOM não foi aberto na aba Fila em 30 min', itens: [] };

    var arquivos = [], falhas = [];
    for (var i = 0; i < lista.length; i++) {
      ui.etapa('Buscando PDF ' + (i + 1) + ' de ' + lista.length + ': ' + lista[i]);
      try {
        var r = await api('pdf', { ss: lista[i] });
        arquivos.push(new W.File([base64Bytes(r.b64)], r.nome, { type: 'application/pdf' }));
      } catch (e) { falhas.push({ ss: lista[i], estado: 'ERRO', obs: 'PDF não veio do espelho: ' + e.message }); }
    }
    if (falhas.length) await api('resultadoFila', { id: id, itens: falhas, resumo: falhas.length + ' PDF(s) não vieram' }).catch(function () {});
    if (!arquivos.length) return { resultado: 'ERRO', resumo: 'Nenhum PDF veio do espelho', itens: [] };

    pf = painelFila();
    if (!pf || !pf.livre) return { resultado: 'CONFERIR', resumo: 'A aba Fila mudou enquanto eu buscava os PDFs', itens: [] };
    var dt = new W.DataTransfer();
    arquivos.forEach(function (f) { dt.items.add(f); });
    pf.arq.files = dt.files;
    pf.arq.dispatchEvent(new Event('change', { bubbles: true }));
    var montou = await esperar(function () {
      var u = lerFila();
      return u && u.itens && u.itens.some(function (it) { return lista.indexOf(it.ss) >= 0; });
    }, 40000);
    if (!montou) return { resultado: 'CONFERIR', resumo: 'Pus os PDFs na aba Fila, mas a fila não se montou', itens: [] };
    st.fila.carregada = true;
    log('Fila montada com ' + arquivos.length + ' PDF(s): confira e clique em ▶ Começar');
    avisar('Fila de baixa montada', 'Confira e clique em ▶ Começar');

    var reportado = {}, ultimoSinal = Date.now(), fim = Date.now() + 5 * 36e5, meus = [];
    while (Date.now() < fim) {
      var u = lerFila(), novos = [];
      meus = u && u.itens ? u.itens.filter(function (it) { return lista.indexOf(it.ss) >= 0; }) : [];
      if (!meus.length) break;
      meus.forEach(function (it) {
        var e = estadoItem(it, u);
        if (e && reportado[it.ss] !== e) { reportado[it.ss] = e; novos.push({ ss: it.ss, estado: e, obs: it.obs || '' }); }
      });
      var feitas = meus.filter(function (it) { return reportado[it.ss] === 'BAIXADA'; }).length;
      var abertas = meus.filter(function (it) { return ['BAIXADA', 'ERRO', 'PULADA'].indexOf(reportado[it.ss]) < 0; }).length;
      if (novos.length || Date.now() - ultimoSinal > 5 * 6e4) {
        try { await api('resultadoFila', { id: id, itens: novos, resumo: feitas + ' de ' + meus.length + ' baixadas' }); ultimoSinal = Date.now(); }
        catch (e) { novos.forEach(function (n) { delete reportado[n.ss]; }); }
      }
      if (!abertas) break;
      ui.etapa('Fila de baixa: ' + feitas + ' de ' + meus.length + ' baixadas');
      await dormir(3000);
    }
    var cont = { BAIXADA: 0, ERRO: 0, CONFERIR: 0, PULADA: 0 }, sobra = [];
    lista.forEach(function (s) {
      var e = reportado[s];
      if (e) cont[e]++;
      else if (!falhas.some(function (f) { return f.ss === s; })) sobra.push({ ss: s, estado: 'CONFERIR', obs: 'saiu da fila sem terminar' });
    });
    var resumo = cont.BAIXADA + ' baixada(s)' + (cont.ERRO ? ', ' + cont.ERRO + ' com erro' : '') + (cont.CONFERIR + sobra.length ? ', ' + (cont.CONFERIR + sobra.length) + ' para conferir' : '') + (cont.PULADA ? ', ' + cont.PULADA + ' pulada(s)' : '');
    return { resultado: cont.ERRO || cont.CONFERIR || sobra.length || falhas.length ? 'CONCLUÍDA COM PENDÊNCIAS' : 'CONCLUÍDA', resumo: resumo, itens: sobra };
  }

  /* ---------- caixa na tela ---------- */
  var st = { ligado: true, pausado: false, rodando: false, prox: 0, proximas: [], ultimo: null, timer: 0, contando: null };
  var logs = lsGet(LS_LOG, []);
  function hora(ms) { var d = new Date(ms); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
  function dataHora(ms) { var d = new Date(ms); return ('0' + d.getDate()).slice(-2) + '/' + ('0' + (d.getMonth() + 1)).slice(-2) + ' ' + hora(ms); }
  function esc(s) { return String(s == null ? '' : s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
  function log(s) { logs.unshift(hora(Date.now()) + ' ' + s); logs = logs.slice(0, 30); lsSet(LS_LOG, logs); desenhar(); }
  function avisar(titulo, corpo) {
    try { if (W.Notification && W.Notification.permission === 'granted') new W.Notification(titulo, { body: corpo, tag: 'agss' }); } catch (e) {}
  }

  var caixa = D.createElement('div');
  caixa.id = 'agss_caixa';
  caixa.style.cssText = 'position:fixed;right:14px;bottom:14px;z-index:2147483000;width:340px;max-height:80vh;overflow:auto;background:#141416;color:#e8e8ea;border:1px solid #2e2e34;border-radius:12px;box-shadow:0 10px 40px rgba(0,0,0,.6);font:13px/1.4 "Segoe UI",Arial,sans-serif';
  D.body.appendChild(caixa);
  var mini = false;

  function desenhar() {
    var cor = !st.ligado ? '#888' : st.pausado ? '#c77700' : st.rodando ? '#1565a8' : '#1e8e3e';
    var estado = !st.ligado ? 'desligado' : st.pausado ? 'pausado' : st.rodando ? 'executando' : 'ligado';
    var h = '<div style="display:flex;align-items:center;gap:8px;padding:8px 10px;background:#000;color:#fff;border-radius:11px 11px 0 0;border-bottom:1px solid #2e2e34">' +
      '<span style="width:10px;height:10px;border-radius:50%;background:' + cor + ';border:2px solid #fff"></span>' +
      '<b style="flex:1">🗓 Agente SS</b><span style="opacity:.8">' + estado + '</span>' +
      '<button data-a="mini" style="' + bt('#232327', '#e8e8ea') + '">' + (mini ? '▢' : '–') + '</button></div>';
    if (!mini) {
      h += '<div style="padding:10px">';
      if (st.contando) {
        h += '<div style="background:#2b2210;border:1px solid #6b5222;border-radius:8px;padding:8px;margin-bottom:8px"><b>Em ' + st.contando.s + ' s</b> vou ' +
          (st.contando.t['MODO'] === 'SALVAR' ? '<b>registrar e salvar</b>' : 'ensaiar (sem salvar)') + ' a descarga da base <b>' + esc(st.contando.t['SS BASE']) + '</b>' +
          (st.contando.t['DESCRIÇÃO'] ? ' — ' + esc(st.contando.t['DESCRIÇÃO']) : '') + '.<div style="margin-top:6px">' +
          '<button data-a="ja" style="' + bt('#3b82f6') + '">Rodar já</button> <button data-a="adiar" style="' + bt('#232327', '#e8e8ea') + '">Adiar 10 min</button> <button data-a="pular" style="' + bt('#232327', '#e8e8ea') + '">Pular esta</button></div></div>';
      }
      if (st.fila) {
        h += '<div style="background:#2b2210;border:1px solid #6b5222;border-radius:8px;padding:8px;margin-bottom:8px">🧾 <b>Fila de baixa do painel: ' + st.fila.n + ' SS</b><br>' +
          (st.fila.carregada ? 'Fila montada. Confira e clique em <b>▶ Começar</b> no 🧾. Eu acompanho e marco as baixadas no painel.' : 'Abra o favorito <b>🧾 Baixa SISCOM</b> e vá na aba <b>Fila</b>: eu ponho os PDFs sozinho.') +
          (st.fila.carregada ? '' : '<div style="margin-top:6px"><button data-a="cancelFila" style="' + bt('#232327', '#e8e8ea') + '">Cancelar fila</button></div>') + '</div>';
        if (st.etapa) h += '<div style="color:#6aa8ff;margin-bottom:6px">▶ ' + esc(st.etapa) + '</div>';
      } else if (st.envio) {
        h += '<div style="background:#12261a;border:1px solid #2f6b45;border-radius:8px;padding:8px;margin-bottom:8px">📤 <b>' + esc(st.envio.ss) + '</b> → <b>' + esc(st.envio.equipe) + '</b><br>' +
          'Clique no favorito <b>📤 Enviar SS</b> e na dupla destacada em verde.<div style="margin-top:6px"><button data-a="cancelEnvio" style="' + bt('#232327', '#e8e8ea') + '">Cancelar envio</button></div></div>';
      } else if (st.etapa) h += '<div style="color:#6aa8ff;margin-bottom:6px">▶ ' + esc(st.etapa) + '</div>';
      if (st.ultimo && st.ultimo.podeSalvar) {
        h += '<div style="background:#12261a;border:1px solid #2f6b45;border-radius:8px;padding:8px;margin-bottom:8px">Ensaio da base <b>' + esc(st.ultimo.t['SS BASE']) + '</b> pronto na tela. Confira os campos.' +
          '<div style="margin-top:6px"><button data-a="salvarAgora" style="' + bt('#16a34a') + '">Salvar agora</button> <button data-a="descartar" style="' + bt('#232327', '#e8e8ea') + '">Descartar</button></div></div>';
      }
      h += '<div style="color:#8b939c">' + (st.ligado && !st.pausado && !st.rodando && st.prox ? 'Próxima checagem às ' + hora(st.prox) + ' (a cada ' + cfg.min + ' min)' : '&nbsp;') + '</div>';
      if (st.proximas.length) {
        h += '<div style="margin-top:6px"><b>Próximas</b><ul style="margin:2px 0 0;padding-left:18px">';
        st.proximas.forEach(function (p) { h += '<li>' + dataHora(p['PRÓXIMA']) + ' · ' + esc(p['SS BASE']) + ' · ' + esc(p['MODO']) + (p['DESCRIÇÃO'] ? ' · ' + esc(p['DESCRIÇÃO']) : '') + '</li>'; });
        h += '</ul></div>';
      }
      h += '<div style="margin-top:8px;display:flex;gap:6px;flex-wrap:wrap">' +
        '<button data-a="checar" style="' + bt('#3b82f6') + '">Checar agora</button>' +
        '<button data-a="pausar" style="' + bt('#232327', '#e8e8ea') + '">' + (st.pausado ? 'Retomar' : 'Pausar') + '</button>' +
        '<select data-a="min" style="border:1px solid #3a3a40;border-radius:5px;background:#232327;color:#e8e8ea">' + [0.5, 1, 2, 5, 10].map(function (n) { return '<option value="' + n + '"' + (n === cfg.min ? ' selected' : '') + '>' + (n < 1 ? '30 s' : n + ' min') + '</option>'; }).join('') + '</select>' +
        (W.Notification && W.Notification.permission === 'default' ? '<button data-a="notif" style="' + bt('#232327', '#e8e8ea') + '">Avisos</button>' : '') +
        '<button data-a="sair" style="' + bt('#232327', '#ff7b72') + '">Desligar</button></div>';
      h += '<div style="margin-top:8px;max-height:160px;overflow:auto;font:12px Consolas,monospace;color:#b9c0c8;background:#0b0b0c;border-radius:6px;padding:6px">' + (logs.map(esc).join('<br>') || 'sem registros') + '</div>';
      h += '<div style="margin-top:4px;color:#8a96a3;font-size:11px">' + VERSAO + '</div></div>';
    }
    caixa.innerHTML = h;
  }
  function bt(fundo, cor) { return 'border:1px solid ' + (fundo === '#232327' ? '#3a3a40' : fundo) + ';background:' + fundo + ';color:' + (cor || '#fff') + ';border-radius:5px;padding:3px 9px;cursor:pointer;font:12.5px "Segoe UI",Arial'; }

  caixa.addEventListener('click', function (e) {
    var a = e.target.getAttribute && e.target.getAttribute('data-a');
    if (!a || a === 'min') return;
    if (a === 'mini') { mini = !mini; desenhar(); }
    else if (a === 'checar') { agendar(0); }
    else if (a === 'pausar') { st.pausado = !st.pausado; log(st.pausado ? 'Pausado' : 'Retomado'); if (!st.pausado) agendar(0); }
    else if (a === 'notif') { try { W.Notification.requestPermission().then(desenhar); } catch (x) {} }
    else if (a === 'sair') { desligar(); }
    else if (st.contando && (a === 'ja' || a === 'adiar' || a === 'pular')) { st.contando.escolha = a; }
    else if (a === 'salvarAgora') { salvarDepoisDoEnsaio(); }
    else if (a === 'cancelEnvio' && st.envio) { st.envio.cancelar = true; }
    else if (a === 'cancelFila' && st.fila) { st.fila.cancelar = true; }
    else if (a === 'descartar') { st.ultimo = null; var lt = botoes(/limpar\s*tela/i)[0]; if (lt) lt.click(); log('Ensaio descartado'); }
  });
  caixa.addEventListener('change', function (e) {
    if (e.target.getAttribute('data-a') === 'min') { cfg.min = +e.target.value; lsSet(LS_CFG, cfg); agendar(cfg.min * 6e4); }
  });

  var ui = { etapa: function (s) { st.etapa = s; desenhar(); } };

  /* ---------- ciclo ---------- */
  var geracao = 0;
  function agendar(ms) {
    var g = ++geracao;
    st.prox = Date.now() + ms; desenhar();
    dormir(ms).then(function () { if (g === geracao) ciclo(); });
  }
  async function ciclo() {
    if (!st.ligado || st.pausado || st.rodando) return;
    aprenderRota();
    try {
      var r = await api('pegar', { agente: VERSAO });
      st.proximas = r.proximas || [];
      if (r.tarefa) await rodar(r.tarefa);
    } catch (e) {
      log('Falha ao falar com o espelho: ' + e.message);
    }
    if (st.ligado) agendar(cfg.min * 6e4);
  }

  async function rodar(t) {
    st.rodando = true; st.ultimo = null;
    var ini = Date.now();
    if (t['TIPO'] === 'FILA') {
      var rf;
      try { rf = await rodarFila(t); } catch (e) { rf = { resultado: 'CONFERIR', resumo: 'Falha no agente: ' + (e && e.message || e), itens: [] }; }
      st.fila = null; st.etapa = '';
      log('Fila: ' + rf.resultado + ' · ' + rf.resumo);
      avisar('Fila de baixa: ' + rf.resultado, rf.resumo);
      for (var tent = 0; tent < 3; tent++) {
        try {
          await api('resultadoFila', { id: t['ID'], itens: rf.itens || [], fim: true, resultado: rf.resultado, resumo: rf.resumo,
            lista: t['LISTA'], duracao: Math.round((Date.now() - ini) / 1000) });
          break;
        } catch (e) { log('Não consegui gravar o fim da fila (' + e.message + '), tentando de novo'); await dormir(5000); }
      }
      st.rodando = false; desenhar();
      return;
    }
    if (t['TIPO'] === 'ENVIO') {
      log('Envio pedido no painel: ' + t['SS BASE'] + ' → ' + t['EQUIPE']);
      var re;
      try { re = await rodarEnvio(t); } catch (e) { st.envio = null; re = { resultado: 'ERRO', resumo: 'Falha no agente: ' + (e && e.message || e) }; }
      st.etapa = '';
      await enviarResultado(t, re, ini);
      st.rodando = false; desenhar();
      return;
    }
    log('Tarefa ' + t['ID'] + ': base ' + t['SS BASE'] + ' (' + t['MODO'] + ')');
    avisar('Agente SS', 'Descarga ' + t['SS BASE'] + ' em ' + cfg.contagem + ' s');
    st.contando = { t: t, s: cfg.contagem, escolha: '' };
    while (st.contando.s > 0 && !st.contando.escolha) { desenhar(); await dormir(1000); st.contando.s--; }
    var escolha = st.contando.escolha; st.contando = null;
    var res;
    if (escolha === 'adiar') res = { resultado: 'ADIADA', minutos: 10, resumo: 'adiada por você' };
    else if (escolha === 'pular') res = { resultado: 'PULADA', resumo: 'pulada por você' };
    else {
      try { res = await descarga(t, ui); } catch (e) { res = { resultado: 'ERRO', resumo: 'Falha no agente: ' + (e && e.message || e) }; }
    }
    st.etapa = '';
    await enviarResultado(t, res, ini);
    if (res.podeSalvar) st.ultimo = { t: t, r: res.retrato, ini: ini, podeSalvar: true };
    st.rodando = false; desenhar();
  }

  async function enviarResultado(t, res, ini) {
    var r = res.retrato || {};
    var det = JSON.stringify({ passos: res.passos || [], retrato: r, url: W.location.pathname, agente: VERSAO });
    log(res.resultado + (res.ssGerada ? ' → ' + res.ssGerada : '') + (res.resumo ? ' · ' + res.resumo : ''));
    avisar('Agente SS: ' + res.resultado, (t['SS BASE'] || '') + (res.ssGerada ? ' → ' + res.ssGerada : '') + (res.resumo ? '\n' + res.resumo : ''));
    for (var i = 0; i < 3; i++) {
      try {
        await api('resultado', {
          id: t['ID'], tipo: t['TIPO'] || 'DESCARGA', ssBase: t['SS BASE'], modo: res.modo || t['MODO'], resultado: res.resultado,
          ssGerada: res.ssGerada || '', resumo: res.resumo || '', detalhe: det, minutos: res.minutos || '', equipeEnviada: res.equipeEnviada || '',
          macro: r.macro || '', localidade: r.localidade || '', endereco: [r.logradouro, r.bairro].filter(String).join(', '),
          duracao: Math.round((Date.now() - ini) / 1000)
        });
        return;
      } catch (e) { log('Não consegui gravar o resultado (' + e.message + '), tentando de novo'); await dormir(5000); }
    }
    log('ATENÇÃO: resultado não gravado no espelho. Anote: ' + res.resultado + ' ' + (res.ssGerada || ''));
  }

  async function salvarDepoisDoEnsaio() {
    var u = st.ultimo;
    if (!u || st.rodando) return;
    st.ultimo = null; st.rodando = true; desenhar();
    var ini = Date.now(), res;
    try { res = await salvar(u.t, u.r, ['Salvar pedido por você depois do ensaio'], ui); } catch (e) { res = { resultado: 'CONFERIR', resumo: 'Falha no agente ao salvar: ' + e.message }; }
    res.modo = 'SALVAR (após ensaio)';
    st.etapa = '';
    await enviarResultado(u.t, res, ini);
    st.rodando = false; desenhar();
  }

  function desligar() {
    st.ligado = false; geracao++;
    try { worker && worker.terminate(); } catch (e) {}
    caixa.remove(); delete W.__agss;
  }

  W.__agss = { mostrar: function () { mini = false; desenhar(); caixa.scrollIntoView && caixa.scrollIntoView(); }, estado: st, _descarga: descarga };

  if (/^__AGSS_/.test(URL_API) && !W.__AGSS_MOCK) { log('Favorito sem endereço do espelho: gere de novo pelo painel.'); st.ligado = false; desenhar(); return; }
  log('Ligado. ' + (lsGet(LS_ROTA, '') ? 'Tela Registrar SS: ' + lsGet(LS_ROTA, '') : 'Abra a tela Registrar SS uma vez para eu aprender o endereço.'));
  aprenderRota();
  api('pegar', { espiar: 1 }).then(function (r) { st.proximas = r.proximas || []; log('Espelho OK'); agendar(3000); })
    .catch(function (e) { log('Espelho não respondeu: ' + e.message); agendar(cfg.min * 6e4); });
})();
