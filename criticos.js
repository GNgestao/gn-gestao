(function() {
  'use strict';

  var N8N = 'https://n8n.srv1610251.hstgr.cloud';

  var DESC = {
    2068: 'Parou abaixo do n\u00edvel (P18)',
    2067: 'Parou acima do n\u00edvel (P17)',
    1066: 'Limites de parada (P17/P18)',
    1046: 'Trincos das portas (P28)',
    1026: 'Contatos das portas (P26)',
    1028: 'Porta n\u00e3o abriu',
    2027: 'Porta n\u00e3o fechou',
    1029: 'Movimento n\u00e3o intencional',
    1030: 'Erro da MCINV (BDL)',
    1032: 'N\u00e3o partiu (timeout na partida)',
    1033: 'N\u00e3o passou pela placa (timeout entre andares)',
    1036: 'Inversor indicou movimento na partida (S0S)',
    1037: 'Freio indicado aberto na partida (BKF)',
    1144: 'Inversor indicou parado em movimento (S0S)',
    1145: 'Freio indicado fechado em movimento (BKF)',
    1050: 'Comunica\u00e7\u00e3o MCP\u2013MCC',
    1060: 'Falha de limites (limite linear)',
    1127: 'Contagem das placas de nivelamento (subida)',
    2127: 'Contagem das placas de nivelamento (subida)',
    1137: 'Contagem das placas de nivelamento (descida)',
    2137: 'Contagem das placas de nivelamento (descida)',
    714:  'Queda de energia',
    1202: 'Queda de energia',
    2250: 'Resgate autom\u00e1tico',
    2251: 'Resgate autom\u00e1tico',
    2252: 'Resgate autom\u00e1tico',
    2253: 'Resgate autom\u00e1tico',
    2254: 'Resgate manual',
    2255: 'Resgate manual',
    1239: 'Chave de resgate',
    2100: 'Falha de renivelamento (chaves)',
    2108: 'Renivelamento: freio n\u00e3o acionou',
    2109: 'Renivelamento: n\u00e3o deslocou a cabina'
  };

  function andFmt(andares) {
    var top = (andares || []).slice(0, 2);
    var resto = (andares || []).length - top.length;
    var partes = top.map(function(a, i) {
      return (i === 0 ? 'Pav. ' : '') + a.andar + ': ' + a.ocorrencias + 'x';
    });
    if (resto > 0) partes.push('+' + resto + (resto === 1 ? ' outro' : ' outros'));
    return partes.join(' \u00b7 ');
  }

  function descCodigo(codigo, descricaoApi) {
    return DESC[Number(codigo)] || descricaoApi || String(codigo);
  }

  // ---- API helpers ----

  function apiGet(path) {
    return fetch(N8N + path).then(function(r) { return r.json(); });
  }

  function apiPost(path, body) {
    return fetch(N8N + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body)
    }).then(function(r) { return r.json(); });
  }

  // ---- Rendering ----

  function renderLista(criticos) {
    var el = document.getElementById('criticosLista');
    if (!el) return;
    if (!criticos || criticos.length === 0) {
      el.innerHTML = '<div style="color:#94a3b8;font-size:.9rem;padding:.5rem 0">Nenhum elevador cadastrado.</div>';
      return;
    }
    el.innerHTML = criticos.map(function(c) {
      return '<div class="critico-item" style="display:flex;align-items:center;justify-content:space-between;padding:.5rem .75rem;background:#1e293b;border-radius:.4rem;margin-bottom:.4rem">'
        + '<span style="color:#e2e8f0;font-size:.9rem"><strong style="color:#38bdf8">' + c.unitId + '</strong> \u2014 ' + (c.apelido || '') + '</span>'
        + '<button onclick="criticosRemover(\'' + c.unitId + '\')" style="background:#374151;border:none;color:#f87171;padding:.25rem .6rem;border-radius:.3rem;cursor:pointer;font-size:.82rem">\u2715 Remover</button>'
        + '</div>';
    }).join('');
  }

  function renderResultados(resultados, horas) {
    var el = document.getElementById('criticosResultados');
    if (!el) return;
    if (!resultados || resultados.length === 0) {
      el.innerHTML = '<div style="color:#94a3b8;font-size:.9rem;padding:.5rem 0">Sem eventos nas \u00faltimas ' + horas + 'h.</div>';
      return;
    }
    el.innerHTML = resultados.map(function(e) {
      var linhas = (e.porCodigo || []).slice(0, 5).map(function(f) {
        var d = descCodigo(f.codigo, f.descricao);
        return '<div style="margin:.18rem 0;font-size:.85rem;color:#cbd5e1">'
          + '\u2022 <span style="color:#38bdf8">' + f.codigo + '</span> ' + d
          + ': <strong>' + f.ocorrencias + 'x</strong>'
          + (f.andares && f.andares.length ? ' \u2014 ' + andFmt(f.andares) : '')
          + (f.destaque ? ' <span style="color:#f87171;font-size:.8rem">\u26a0</span>' : '')
          + '</div>';
      }).join('');
      var energia = e.quedasEnergia > 0
        ? '<div style="color:#fbbf24;font-size:.82rem;margin-top:.25rem">\u26a1 ' + e.quedasEnergia + ' queda(s) de energia</div>'
        : '';
      return '<div style="background:#1e293b;border-radius:.5rem;padding:.75rem 1rem;margin-bottom:.6rem;border-left:3px solid #38bdf8">'
        + '<div style="display:flex;justify-content:space-between;align-items:baseline;margin-bottom:.35rem">'
        + '<span style="color:#38bdf8;font-weight:600">' + e.unitId + ' \u2014 ' + (e.apelido || '') + '</span>'
        + '<span style="color:#94a3b8;font-size:.8rem">' + (e.totalEventos || 0) + ' eventos</span>'
        + '</div>'
        + linhas + energia
        + '</div>';
    }).join('');
  }

  // ---- Public API (called from index.html) ----

  window.criticosInit = function() {
    criticosCarregarLista();
  };

  window.criticosCarregarLista = function() {
    var el = document.getElementById('criticosLista');
    if (el) el.innerHTML = '<div style="color:#94a3b8;font-size:.85rem">Carregando\u2026</div>';
    apiGet('/webhook/gn-criticos-listar').then(function(d) {
      if (d.ok) renderLista(d.criticos || []);
      else if (el) el.innerHTML = '<div style="color:#f87171;font-size:.85rem">Erro ao carregar lista.</div>';
    }).catch(function() {
      if (el) el.innerHTML = '<div style="color:#f87171;font-size:.85rem">Erro de conex\u00e3o.</div>';
    });
  };

  window.criticosAdicionar = function() {
    var inp = document.getElementById('criticosInputUnitId');
    if (!inp) return;
    var unitId = inp.value.trim();
    if (!unitId) return;
    var btn = document.getElementById('criticosBtnAdicionar');
    if (btn) btn.disabled = true;
    apiPost('/webhook/gn-criticos-adicionar', { unitId: unitId })
      .then(function(d) {
        if (btn) btn.disabled = false;
        if (d.ok) {
          inp.value = '';
          criticosCarregarLista();
        } else {
          alert(d.erro || 'Erro ao adicionar.');
        }
      }).catch(function() {
        if (btn) btn.disabled = false;
        alert('Erro de conex\u00e3o.');
      });
  };

  window.criticosRemover = function(unitId) {
    if (!confirm('Remover elevador ' + unitId + ' dos cr\u00edticos?')) return;
    apiPost('/webhook/gn-criticos-remover', { unitId: unitId })
      .then(function(d) {
        if (d.ok) criticosCarregarLista();
        else alert(d.erro || 'Erro ao remover.');
      }).catch(function() {
        alert('Erro de conex\u00e3o.');
      });
  };

  window.criticosAnalisar = function() {
    var selEl = document.getElementById('criticosHorasSel');
    var horas = selEl ? Number(selEl.value) : 24;
    var btn = document.getElementById('criticosBtnAnalisar');
    var el = document.getElementById('criticosResultados');
    if (btn) btn.disabled = true;
    if (el) el.innerHTML = '<div style="color:#94a3b8;font-size:.85rem">Analisando\u2026 pode levar alguns segundos.</div>';
    apiPost('/webhook/gn-criticos-analisar', { horas: horas })
      .then(function(d) {
        if (btn) btn.disabled = false;
        if (d.ok) {
          renderResultados(d.resultados || [], horas);
          document.getElementById('criticosBtnExportarPdf').style.display = 'inline-block';
          window._criticosUltimosResultados = d;
        } else if (d.erroGeral === 'token_max') {
          if (el) el.innerHTML = '<div style="color:#f87171;font-size:.9rem">\u26a0\ufe0f Token do MAX expirado. Renove o token e tente novamente.</div>';
        } else {
          if (el) el.innerHTML = '<div style="color:#f87171;font-size:.9rem">Erro na an\u00e1lise: ' + (d.erro || 'falha') + '</div>';
        }
      }).catch(function() {
        if (btn) btn.disabled = false;
        if (el) el.innerHTML = '<div style="color:#f87171;font-size:.85rem">Erro de conex\u00e3o.</div>';
      });
  };

  window.criticosExportarPdf = function() {
    var d = window._criticosUltimosResultados;
    if (!d || !d.resultados || d.resultados.length === 0) return;

    var horas = d.horas || 24;
    var geradoEm = d.geradoEm ? new Date(d.geradoEm) : new Date();
    var dataFmt = geradoEm.toLocaleDateString('pt-BR', { timeZone: 'America/Recife', day: '2-digit', month: '2-digit', year: 'numeric' });
    var horaFmt = geradoEm.toLocaleTimeString('pt-BR', { timeZone: 'America/Recife', hour: '2-digit', minute: '2-digit' });

    var rows = d.resultados.map(function(e) {
      var falhas = (e.porCodigo || []).slice(0, 5).map(function(f) {
        var desc = descCodigo(f.codigo, f.descricao);
        var ands = andFmt(f.andares);
        return '<tr><td style="padding:.3rem .6rem;color:#1e40af;font-weight:600">' + f.codigo + '</td>'
          + '<td style="padding:.3rem .6rem">' + desc + '</td>'
          + '<td style="padding:.3rem .6rem;text-align:center;font-weight:600">' + f.ocorrencias + '</td>'
          + '<td style="padding:.3rem .6rem;color:#475569">' + (ands || '-') + '</td></tr>';
      }).join('');
      var energiaRow = e.quedasEnergia > 0
        ? '<tr><td colspan="4" style="padding:.3rem .6rem;color:#92400e">\u26a1 ' + e.quedasEnergia + ' queda(s) de energia no per\u00edodo</td></tr>'
        : '';
      return '<div style="margin-bottom:1.5rem;page-break-inside:avoid">'
        + '<h3 style="margin:0 0 .5rem;font-size:1rem;color:#1e40af">' + e.unitId + ' \u2014 ' + (e.apelido || '') + ' <span style="font-weight:400;color:#475569;font-size:.88rem">(' + (e.totalEventos || 0) + ' eventos)</span></h3>'
        + '<table style="width:100%;border-collapse:collapse;font-size:.88rem">'
        + '<thead><tr style="background:#e2e8f0"><th style="padding:.3rem .6rem;text-align:left">C\u00f3digo</th><th style="padding:.3rem .6rem;text-align:left">Descri\u00e7\u00e3o</th><th style="padding:.3rem .6rem;text-align:center">Ocorr.</th><th style="padding:.3rem .6rem;text-align:left">Andares</th></tr></thead>'
        + '<tbody>' + falhas + energiaRow + '</tbody>'
        + '</table></div>';
    }).join('');

    var html = '<!doctype html><html><head><meta charset="utf-8">'
      + '<title>Elevadores Cr\u00edticos</title>'
      + '<style>body{font-family:sans-serif;padding:1.5rem;color:#1e293b}h1{font-size:1.2rem;margin-bottom:.25rem}p{margin:.2rem 0;font-size:.88rem;color:#475569}@media print{body{padding:.5rem}}</style>'
      + '</head><body>'
      + '<h1>Elevadores Cr\u00edticos</h1>'
      + '<p>Per\u00edodo: \u00faltimas ' + horas + 'h \u2014 Gerado em: ' + dataFmt + ' \u00e0s ' + horaFmt + '</p>'
      + '<hr style="margin:.75rem 0;border:none;border-top:1px solid #cbd5e1">'
      + rows
      + '<\/body><\/html>';

    var w = window.open('', '_blank');
    if (!w) return;
    w.document.write(html);
    w.document.close();
    w.focus();
    setTimeout(function() { w.print(); }, 400);
  };

})();
