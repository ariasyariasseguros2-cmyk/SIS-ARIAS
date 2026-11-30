(function () {
  // Elementos principales
  const fileEl = document.getElementById('pdfFile');
  const issuerEl = document.getElementById('issuer');
  const btnUpload = document.getElementById('btnUpload');
  const btnSave = document.getElementById('btnSave');
  const tbody = document.querySelector('#extractTable tbody');
  const hint = document.getElementById('extractHint');
  const subAgenteTopEl = document.getElementById('subAgenteTop');
  const ejecutivoTopEl = document.getElementById('ejecutivoTop');
  const estadoTopEl = document.getElementById('estadoTop');
  const tipoPagoTopEl = document.getElementById('tipoPagoTop');
  const tipoDocTopEl = document.getElementById('tipoDocTop'); // Referencia al input de Tipo Doc
  const nroOperacionTopEl = document.getElementById('nroOperacionTop'); // NUEVO: Nro Operación global
  const endosatarioTopEl = document.getElementById('endosatarioTop'); // NUEVO
  const tipoVigenciaTopEl = document.getElementById('tipoVigenciaTop'); // NUEVO
  const aseguradaTopEl = document.getElementById('aseguradaTop'); // Campo superior de asegurada (texto)
  const btnEditAseguradaTopEl = document.getElementById('btnEditAseguradaTop');
  const motivoTopEl = document.getElementById('motivoTop'); // Campo superior de motivo (texto)
  const anexosFilesEl = document.getElementById('anexosFiles'); // NUEVO: Input de anexos
  const anexosListEl = document.getElementById('anexosList'); // NUEVO: Lista de anexos
  const facturasFilesEl = document.getElementById('facturasFiles');
  const facturasListEl = document.getElementById('facturasList');
  const uploadTitleEl = document.getElementById('uploadTitle');
  const uploadSubtitleEl = document.getElementById('uploadSubtitle');
  const uploadTitleMobileEl = document.getElementById('uploadTitleMobile');
  const uploadSubtitleMobileEl = document.getElementById('uploadSubtitleMobile');
  const appendUploadZoneEl = document.getElementById('appendUploadZone');
  const fileElAppend = document.getElementById('pdfFileAppend');
  const btnUploadAppend = document.getElementById('btnUploadAppend');
  const appendUploadTitleEl = document.getElementById('appendUploadTitle');
  const appendUploadSubtitleEl = document.getElementById('appendUploadSubtitle');
  const appendUploadTitleMobileEl = document.getElementById('appendUploadTitleMobile');
  const appendUploadSubtitleMobileEl = document.getElementById('appendUploadSubtitleMobile');
  // Campos de comisiones (superior)
  const pctComCompaniaEl   = document.getElementById('pctComCompania');
  const impComCompaniaEl   = document.getElementById('impComCompania');
  const pctComSubAgenteEl  = document.getElementById('pctComSubAgente');
  const impComSubAgenteEl  = document.getElementById('impComSubAgente');
  // Botones adicionales
  const btnClear = document.getElementById('btnClear');
  const btnAgregarPoliza = document.getElementById('btnAgregarPoliza');

  function __normalizeStr(s) {
    return (s || '').toString().normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
  }
  function __basename(s) {
    const raw = (s || '').toString().replace(/\\/g, '/');
    const parts = raw.split('/');
    return parts[parts.length - 1] || raw;
  }
  function isGestorUser() {
    const u = (window.currentUser || {});
    const email = __normalizeStr(u.email);
    const name = __normalizeStr(u.displayName);
    return (
      email === 'gestor@ariasyarias.com' ||
      name.includes('kevin') && name.includes('murieta') ||
      name === 'kevin murieta'
    );
  }
  const IS_KEVIN_USER = isGestorUser();
  function currentTipoDocValue() {
    return (tipoDocTopEl && tipoDocTopEl.value) ? String(tipoDocTopEl.value).trim().toUpperCase() : '';
  }
  function isInclusionModeActive() {
    return currentTipoDocValue() === 'INCLUSIÓN' || currentTipoDocValue() === 'INCLUSION';
  }
  function canUseExtraFields() {
    return !!(IS_KEVIN_USER && isInclusionModeActive());
  }
  function updateAppendZoneVisibility() {
    const enabled = !!(IS_KEVIN_USER && isInclusionModeActive());

    if (fileEl) {
      if (enabled) {
        fileEl.setAttribute('multiple', 'multiple');
      } else {
        fileEl.removeAttribute('multiple');
      }
      if (uploadTitleEl) {
        uploadTitleEl.textContent = enabled
          ? 'Cargar Pólizas (PDFs Múltiples — Inclusión)'
          : (IS_KEVIN_USER ? 'Cargar Póliza (PDF)' : 'Cargar Póliza (PDF)');
      }
      if (uploadSubtitleEl) {
        uploadSubtitleEl.textContent = enabled
          ? 'Sube 1 o varios PDFs para extraer datos automáticamente de todos ellos (modo reemplazo si hay datos existentes)'
          : 'Sube el documento original para extraer datos automáticamente';
      }
      if (uploadTitleMobileEl) {
        uploadTitleMobileEl.innerHTML = enabled
          ? '<i class="bi bi-file-earmark-pdf-fill me-2 text-primary"></i>Cargar Pólizas (PDFs Múltiples)'
          : '<i class="bi bi-file-earmark-pdf-fill me-2 text-primary"></i>Cargar Póliza (PDF)';
      }
      if (uploadSubtitleMobileEl) {
        uploadSubtitleMobileEl.textContent = enabled
          ? 'Sube varios PDFs y extrae datos de todos a la vez'
          : 'Sube el PDF para extraer datos automáticamente';
      }
    }

    if (appendUploadZoneEl) {
      if (enabled) appendUploadZoneEl.classList.remove('d-none');
      else appendUploadZoneEl.classList.add('d-none');
    }

    if (fileElAppend) {
      if (enabled) fileElAppend.setAttribute('multiple', 'multiple');
      else fileElAppend.removeAttribute('multiple');
    }

    if (enabled) {
      if (appendUploadTitleEl) appendUploadTitleEl.textContent = 'Agregar Otro Documento (Acumular — Inclusión)';
    } else {
      if (appendUploadTitleEl) appendUploadTitleEl.textContent = 'Agregar Otro Documento (Acumular)';
    }
  }
  updateAppendZoneVisibility();
  if (tipoDocTopEl) {
    tipoDocTopEl.addEventListener('change', updateAppendZoneVisibility);
  }

  let subAgenteEl = subAgenteTopEl || document.getElementById('subAgente');
  let extractedItems = [];
  let allAnexos = []; // NUEVO: Acumulador de archivos anexos
  let allFacturas = [];
  let rowFacturasMap = new Map();
  let cuotaFacturaFileMap = new Map();
  let autoSaveTimer = null;
  const AUTO_SAVE_ENABLED = false;
  let isSaving = false;
  let lastUploadedFilename = null;
  let productsCache = null;
  let tipoVigenciaManualOverride = false;
  let aseguradaTopDirty = false;
  let motivoTopDirty = false;
  const finVigenciaManualOverrides = new Set();
  const expandedRows = new Set();
  function computeFinVigenciaTrimestral(inicioVigenciaStr) {
    const start = parseDMYDateStrict(inicioVigenciaStr);
    if (!start) return '';
    const end = addMonthsClamped(start, 3);
    return formatDateToDMY(end);
  }
  try { if (btnSave) btnSave.setAttribute('type', 'button'); } catch (e) {}

  function setIssuerFromProvider(provider) {
    if (!issuerEl || !provider) return;
    const prov = String(provider || '').toLowerCase();
    const opts = Array.from(issuerEl.options || []);
    let candidates = [];

    if (prov === 'pacifico' || prov === 'pacifico_salud') {
      candidates = ['pacifico'];
    } else if (prov === 'sanitas') {
      candidates = ['sanitas'];
    } else if (prov === 'positiva' || prov === 'lpv-vida-ley' || prov === 'lpv-pension' || prov === 'lpv-salud') {
      candidates = ['lpv-salud', 'lpv-pension', 'lpv-vida-ley', 'positiva'];
    } else if (prov === 'protecta' || prov === 'proctecta') {
      candidates = ['proctecta'];
    } else if (prov === 'mapfre' || prov === 'mapfre-vida-ley' || prov === 'mapfre-vehicular' || prov === 'mapfre-equipo-contratistas') {
      candidates = ['mapfre-vida-ley', 'mapfre'];
    } else if (prov === 'crecer' || prov === 'vida-ley-crecer') {
      candidates = ['crecer'];
    }

    for (const slug of candidates) {
      const opt = opts.find(o => (o.value || '').toLowerCase() === slug);
      if (opt) {
        issuerEl.value = opt.value;
        break;
      }
    }
  }

  // Ventana modal de carga (Bootstrap) y alternativa con SweetAlert2
  const loadingModalEl = document.getElementById('loadingModal');
  const loadingModalMsgEl = document.getElementById('loadingModalMsg');
  const loadingModalElapsedEl = document.getElementById('loadingModalElapsed');
  let loadingModal, loadingInterval = null;
  if (loadingModalEl && window.bootstrap) {
    loadingModal = new bootstrap.Modal(loadingModalEl, { backdrop: 'static', keyboard: false });
  }
  function showLoading(msg) {
    if (!loadingModal) return;
    if (msg && loadingModalMsgEl) loadingModalMsgEl.textContent = msg;
    loadingModal.show();
    const start = performance.now();
    clearInterval(loadingInterval);
    loadingInterval = setInterval(() => {
      const secs = ((performance.now() - start) / 1000).toFixed(1);
      if (loadingModalElapsedEl) loadingModalElapsedEl.textContent = `${secs}s`;
    }, 100);
  }
  function hideLoading() {
    if (!loadingModal) return;
    clearInterval(loadingInterval);
    loadingInterval = null;
    loadingModal.hide();
  }

  // SweetAlert2 como preferencia
  let swalInterval = null;
  function openLoadingSwal(msg, opts) {
    if (window.Swal) {
      const totalFiles = Number(opts && opts.totalFiles) || 0;
      const multi = totalFiles > 1;
      const html = multi ? `
          <div id="swalProgressInfo" class="mb-2 text-start text-muted small">
            Preparando…
          </div>
          <div class="d-flex align-items-center gap-3">
            <span class="spinner-border text-primary" role="status" aria-hidden="true"></span>
            <div>Tiempo transcurrido: <b id="swalElapsed">0.0s</b></div>
          </div>
        ` : `
          <div class="d-flex align-items-center gap-3">
            <span class="spinner-border text-primary" role="status" aria-hidden="true"></span>
            <div>Tiempo transcurrido: <b id="swalElapsed">0.0s</b></div>
          </div>
        `;
      Swal.fire({
        title: msg || 'Procesando PDF…',
        html,
        customClass: { popup: 'anadir-poliza-loading-swal' },
        allowOutsideClick: false,
        allowEscapeKey: false,
        showConfirmButton: false,
        didOpen: () => {
          const start = performance.now();
          clearInterval(swalInterval);
          swalInterval = setInterval(() => {
            const secs = ((performance.now() - start) / 1000).toFixed(1);
            const el = Swal.getHtmlContainer()?.querySelector('#swalElapsed');
            if (el) el.textContent = `${secs}s`;
          }, 100);
        },
        willClose: () => {
          clearInterval(swalInterval);
          swalInterval = null;
        }
      });
    } else {
      // Fallback al modal Bootstrap si no hay Swal
      showLoading(msg || 'Procesando PDF…');
    }
  }
  function setLoadingSwalProgress(idx1Based, total, fileName, extraMsg) {
    if (!window.Swal) return;
    const box = Swal.getHtmlContainer()?.querySelector('#swalProgressInfo');
    if (!box) return;
    const name = fileName ? ` — <b>${String(fileName).replace(/</g,'&lt;')}</b>` : '';
    const extra = extraMsg ? `<br><span class="ms-3 text-primary">${String(extraMsg).replace(/</g,'&lt;')}</span>` : '';
    box.innerHTML = `Procesando PDF <b>${idx1Based}</b> de <b>${total}</b>${name}${extra}`;
  }
  function closeLoadingSwal() {
    if (window.Swal) {
      Swal.close();
    } else {
      hideLoading();
    }
  }

  // render() y normalizeItem
  function ensureSubAgente() {
    subAgenteEl = document.getElementById('subAgente');
    if (subAgenteEl) return;

    const host = Array.from(document.querySelectorAll('.card .card-body'))
      .find(el => el.textContent.toLowerCase().includes('cliente seleccionado'));
    if (!host) return;

  }

  ensureSubAgente();

  function populateSubAgenteOptions() {
    const el = subAgenteTopEl || document.getElementById('subAgente');
    if (!el) return;
    const base = Array.from(el.options).map(o => o.value);
    const incoming = (window.availableSubagentes || []).filter(x => !!x && x.trim() !== '');
    incoming.forEach(val => {
      if (!base.includes(val)) {
        const opt = document.createElement('option');
        opt.value = val;
        opt.textContent = val;
        el.appendChild(opt);
      }
    });
  }
  populateSubAgenteOptions();

  // Preseleccionar si viene del servidor
  if (subAgenteEl && window.selectedCliente) {
    const nombreSubagente = (window.selectedCliente.subagente || '').trim();
    const normalize = (s) => (s || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
    if (nombreSubagente) {
      const opts = Array.from(subAgenteEl.options || []);
      let opt = opts.find(o => {
        const txt = (o.textContent || '').trim();
        const val = (o.value || '').trim();
        return txt === nombreSubagente || val === nombreSubagente ||
               normalize(txt) === normalize(nombreSubagente) ||
               normalize(val) === normalize(nombreSubagente);
      });
      if (!opt) {
        opt = document.createElement('option');
        opt.value = nombreSubagente;
        opt.textContent = nombreSubagente;
        subAgenteEl.appendChild(opt);
      }
      subAgenteEl.value = opt.value;
    }
  }

  // Fallback: establecer Sub Agente por defecto
  (function () {
    const el = subAgenteTopEl || document.getElementById('subAgente');
    if (!el) return;
    if (el.value && el.selectedIndex > 0) return;
    const def = 'ARIAS Y ARIAS';
    const normalize = (s) => (s || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
    const opts = Array.from(el.options || []);
    let opt = opts.find(o => {
      const txt = (o.textContent || '').trim();
      const val = (o.value || '').trim();
      return normalize(txt) === normalize(def) || normalize(val) === normalize(def);
    });
    if (!opt) {
      opt = document.createElement('option');
      opt.value = def;
      opt.textContent = def;
      el.appendChild(opt);
    }
    el.value = opt.value;
    sortSelectOptions('subAgenteTop');
  })();

  function sortSelectOptions(id) {
    const el = document.getElementById(id);
    if (!el) return;
    const options = Array.from(el.options);
    if (options.length <= 1) return;
    const first = options[0].value === "" ? options.shift() : null;
    options.sort((a, b) => a.text.localeCompare(b.text));
    el.innerHTML = "";
    if (first) el.appendChild(first);
    options.forEach(o => el.appendChild(o));
  }

  // Preseleccionar Ejecutivo si viene del servidor
  if (ejecutivoTopEl && window.selectedCliente) {
    const nombreEjecutivo = (window.selectedCliente.ejecutivo || '').trim();
    const normalize = (s) => (s || '').normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase().trim();
    if (nombreEjecutivo) {
      const opts = Array.from(ejecutivoTopEl.options || []);
      let opt = opts.find(o => {
        const txt = (o.textContent || '').trim();
        const val = (o.value || '').trim();
        return txt === nombreEjecutivo || val === nombreEjecutivo ||
               normalize(txt) === normalize(nombreEjecutivo) ||
               normalize(val) === normalize(nombreEjecutivo);
      });
      if (!opt) {
        opt = document.createElement('option');
        opt.value = nombreEjecutivo;
        opt.textContent = nombreEjecutivo;
        ejecutivoTopEl.appendChild(opt);
      }
      ejecutivoTopEl.value = opt.value;
    }
    sortSelectOptions('ejecutivoTop');
  }

  // Helper: construir opciones del select de Ramo
  function buildRamoOptions(selected) {
    const abbrs = (window.ramosAbbrs || []).filter(x => !!x && x.trim() !== '');
    // Ordenar alfabéticamente
    abbrs.sort((a, b) => a.localeCompare(b));
    const opts = [`<option value="">Selecciona...</option>`];
    abbrs.forEach(val => {
      const sel = (selected || '').trim() === val ? ' selected' : '';
      opts.push(`<option value="${val}"${sel}>${val}</option>`);
    });
    return opts.join('');
  }
  function __normRamoText(s) {
    const raw = (s || '').toString().trim();
    if (!raw) return '';
    let out = raw.toUpperCase();
    try { out = out.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) {}
    out = out.replace(/[^\w\s\/-]+/g, ' ');
    out = out.replace(/\s+/g, ' ').trim();
    return out;
  }
  function __mapRamoToAbbr(ramo, abbrs) {
    const r0 = (ramo || '').toString().trim();
    if (!r0) return '';
    if (abbrs.includes(r0)) return r0;
    const r = __normRamoText(r0);
    if (!r) return '';
    const abbrsNorm = (abbrs || []).map(x => ({ raw: x, norm: __normRamoText(x) })).filter(x => x.norm);
    const exact = abbrsNorm.find(x => x.norm === r);
    if (exact) return exact.raw;
    const tokens = r.split(' ').filter(Boolean);
    let best = null;
    let bestScore = -1;
    for (const a of abbrsNorm) {
      let score = 0;
      for (const t of tokens) {
        if (t.length < 3) continue;
        if (a.norm.includes(t)) score += Math.min(6, t.length);
      }
      if ((r.includes('VEHIC') || r.includes('AUTOMOV')) && (a.norm.includes('VEHIC') || a.norm.includes('AUTOMOV'))) score += 10;
      if (r.includes('ACCIDENT') && a.norm.includes('ACCIDENT')) score += 10;
      if (r.includes('SCTR') && a.norm.includes('SCTR')) score += 10;
      if (score > bestScore) { bestScore = score; best = a.raw; }
    }
    return bestScore > 0 ? (best || '') : '';
  }
  function buildRamoSelect(selected) {
    const t = (selected || '').toString();
    return `<select class="form-select ramo-select" title="${t.toUpperCase()}">${buildRamoOptions(selected)}</select>`;
  }
  function populateRamoProductoTopOptions() { /* Campo de texto: sin opciones */ }
  populateRamoProductoTopOptions();

  // Helpers de primas
  function parseNumber(val) {
    const raw0 = val === undefined || val === null ? '' : String(val).trim();
    if (!raw0) return NaN;
    let raw = raw0.replace(/[−–—]/g, '-');
    let parenNeg = false;
    const parenMatch = raw.match(/^\((.*)\)$/);
    if (parenMatch) {
      parenNeg = true;
      raw = (parenMatch[1] || '').toString().trim();
    }
    const cleaned = raw.replace(/[^\d.,-]/g, '');
    const lastDot = cleaned.lastIndexOf('.');
    const lastComma = cleaned.lastIndexOf(',');
    const sep = Math.max(lastDot, lastComma);
    let intPart;
    let decPart;
    if (sep === -1) {
      intPart = cleaned.replace(/[^\d-]/g, '');
      decPart = '';
    } else {
      intPart = cleaned.slice(0, sep).replace(/[^\d-]/g, '');
      decPart = cleaned.slice(sep + 1).replace(/[^\d]/g, '');
    }
    const negative = parenNeg || intPart.startsWith('-') || cleaned.startsWith('-');
    const intDigits = intPart.replace(/-/g, '');
    const signedInt = negative ? `-${intDigits}` : intDigits;
    const combined = decPart ? `${signedInt}.${decPart}` : signedInt;
    const num = parseFloat(combined);
    return Number.isFinite(num) ? num : NaN;
  }
  function hasValue(val) {
    return val !== undefined && val !== null && String(val).trim() !== '';
  }
  function asTrimmedString(val) {
    return hasValue(val) ? String(val).trim() : '';
  }
  function firstFilledValue(...values) {
    for (const value of values) {
      if (hasValue(value)) return value;
    }
    return '';
  }
  function mapCurrencySymbol(val) {
    const raw = (val || '').toString().trim();
    if (!raw) return '';
    const up = raw.toUpperCase();
    if (up.includes('SOL') || up === 'PEN' || up.startsWith('S/')) return 'S/';
    if (up.includes('DOLAR') || up.includes('DÓLAR') || up.includes('DÓLARES') || up.includes('USD') || up.includes('US$') || up === '$') return 'US$';
    return raw;
  }
  function normalizeTipoDocKey(val) {
    return (val || '')
      .toString()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, '')
      .trim()
      .toUpperCase();
  }
  function isDevolucionSelected() {
    return normalizeTipoDocKey(tipoDocTopEl?.value || '') === 'DEVOLUCION';
  }
  function __itemSinPrimaFlag(it) {
    const est = String((it && it.estado) || '').trim().toUpperCase();
    const fp = String((it && it.forma_pago) || '').trim().toUpperCase();
    return est === 'SIN PRIMA' || fp === 'SIN PRIMA';
  }
  function isNeteoTipoDoc(val) {
    const k = normalizeTipoDocKey(val || (tipoDocTopEl?.value || ''));
    return k === 'NETEO' || k.startsWith('NETEO');
  }
  function isNeteoOrSinPrima(it) {
    if (isNeteoTipoDoc(tipoDocTopEl?.value || '')) return true;
    if (__itemSinPrimaFlag(it)) return true;
    return false;
  }
  function formatSignedAmount(value, digits = 2) {
    const num = parseNumber(value);
    if (!Number.isFinite(num)) return '';
    const signed = isDevolucionSelected() ? -Math.abs(num) : Math.abs(num);
    return signed.toFixed(digits);
  }
  function normalizeSignedEditableText(text) {
    const cleaned = sanitizeNumericText(text);
    if (!isDevolucionSelected() || !cleaned || cleaned === '-') return cleaned;
    return `-${cleaned.replace(/^-/, '')}`;
  }
  function normalizeFinancialSigns(item) {
    if (!item) return item;
    const amountFields = [
      'prima_comercial',
      'prima_neta',
      'prima_comercial_igv',
      'prima_total',
      'comision_compania_importe',
      'comision_subagente_importe'
    ];
    amountFields.forEach(field => {
      const raw = item[field];
      if (raw === undefined || raw === null || raw === '') return;
      const signed = formatSignedAmount(raw);
      if (signed !== '') item[field] = signed;
    });
    return item;
  }
  function computePrimaNetaFromComercial(val) {
    const num = parseNumber(val);
    if (!Number.isFinite(num)) return '';
    return formatSignedAmount(num / 1.03);
  }
  function computePrimaComercialFromNeta(val) {
    const num = parseNumber(val);
    if (!Number.isFinite(num)) return '';
    return formatSignedAmount(num * 1.03);
  }
  function computePrimaIGVFromComercial(val) {
    const num = parseNumber(val);
    if (!Number.isFinite(num)) return '';
    return formatSignedAmount(num * 1.18);
  }
  function computePrimaComercialFromTotal(val) {
    const num = parseNumber(val);
    if (!Number.isFinite(num)) return '';
    return formatSignedAmount(num / 1.18);
  }

  // Números y comisiones
  function computeCommissionAmount(netaStr, pctStr) {
    const neta = parseNumber(netaStr);
    const pctVal = parseNumber(pctStr);
    if (!Number.isFinite(neta) || !Number.isFinite(pctVal)) return '';
    const ratio = pctVal <= 1 ? pctVal : (pctVal / 100);
    return formatSignedAmount(neta * ratio);
  }
  // NUEVO: cálculo de Importe Comisión Sub Agente desde Importe Cía y % Sub Agente
  function computeSubAgentCommissionAmount(compImportStr, subPctStr) {
    const comp = parseNumber(compImportStr);
    const pctVal = parseNumber(subPctStr);
    if (!Number.isFinite(comp) || !Number.isFinite(pctVal)) return '';
    const ratio = pctVal <= 1 ? pctVal : (pctVal / 100);
    // Lógica solicitada: dividir entre * 1 antes de aplicar el porcentaje
    const base = comp * 1;
    return formatSignedAmount(base * ratio);
  }
  function formatPctForInput(num) {
    if (!Number.isFinite(num)) return '';
    const rounded = Math.round(num * 100) / 100;
    let s = rounded.toFixed(2);
    s = s.replace(/\.00$/, '').replace(/(\.\d)0$/, '$1');
    return s;
  }
  function computeCompanyPctFromImport(netaStr, compImportStr) {
    const neta = parseNumber(netaStr);
    const imp = parseNumber(compImportStr);
    if (!Number.isFinite(neta) || neta === 0 || !Number.isFinite(imp)) return '';
    return formatPctForInput((imp / neta) * 100);
  }
  function setCompanyCommissionSource(item, source) {
    if (!item) return;
    item.__companyCommissionSource = source || '';
  }
  function shouldKeepCompanyCommission(item) {
    if (!item) return false;
    const source = String(item.__companyCommissionSource || '').trim().toLowerCase();
    if (source !== 'extraido' && source !== 'manual') return false;
    return String(item.comision_compania_importe || '').trim() !== '';
  }
  function syncAseguradaTopLock(forceLock = false) {
    if (!aseguradaTopEl) return;
    const hasValue = String(aseguradaTopEl.value || '').trim() !== '';

    if (!hasValue) {
      aseguradaTopEl.readOnly = false;
      btnEditAseguradaTopEl?.classList.add('d-none');
      return;
    }

    if (forceLock) {
      aseguradaTopEl.readOnly = true;
      btnEditAseguradaTopEl?.classList.remove('d-none');
    }
  }
  function syncAseguradaTopToItems(items, force = false) {
    if (!force && !aseguradaTopDirty) return items;
    const list = Array.isArray(items) ? items : [];
    const aseguradaTop = String(aseguradaTopEl?.value || '').trim();
    list.forEach(item => {
      if (!item) return;
      item.asegurada = aseguradaTop;
    });
    return list;
  }
  function syncMotivoTopToItems(items, force = false) {
    return Array.isArray(items) ? items : [];
  }
  function normalizePolicyLookupKey(value) {
    return String(value || '').replace(/\s+/g, '').trim().toLowerCase();
  }
  function normalizeRamoFromPolicyHit(ramo) {
    const raw = String(ramo || '').trim();
    if (!raw) return '';
    const abbrs = (window.ramosAbbrs || []).map(s => String(s || '').trim()).filter(Boolean);
    return __mapRamoToAbbr(raw, abbrs) || raw;
  }
  async function fetchPolicyDataByPoliza(numeroPoliza) {
    const poliza = String(numeroPoliza || '').trim();
    if (!poliza) return null;
    try {
      const res = await fetch(`/api/polizas/search?q=${encodeURIComponent(poliza)}&type=historica`);
      const data = await res.json();
      const rows = Array.isArray(data?.rows) ? data.rows : [];
      if (!rows.length) return null;

      const needle = normalizePolicyLookupKey(poliza);
      const exact = rows.find(r => normalizePolicyLookupKey(r?.poliza) === needle);
      const hit = exact || (rows.length === 1 ? rows[0] : null);
      if (!hit) return null;

      return {
        asegurada: String(hit?.asegurada || '').trim(),
        ramo: normalizeRamoFromPolicyHit(hit?.ramo),
        ramos_producto: String(hit?.producto || hit?.ramos_producto || '').trim()
      };
    } catch (err) {
      console.error('Error fetching policy data by poliza:', err);
      return null;
    }
  }
  function applyPolicyDataToItem(item, policyData) {
    if (!item || !policyData) return false;

    let changed = false;
    const asegurada = String(policyData.asegurada || '').trim();
    const ramo = String(policyData.ramo || '').trim();
    const producto = String(policyData.ramos_producto || '').trim();

    if (asegurada && String(item.asegurada || '').trim() === '') {
      item.asegurada = asegurada;
      changed = true;
    }
    if (ramo && String(item.ramo || '').trim() !== ramo) {
      item.ramo = ramo;
      changed = true;
    }
    if (producto && String(item.ramos_producto || '').trim() !== producto) {
      item.ramos_producto = producto;
      changed = true;
    }

    return changed;
  }
  async function hydratePolicyDataFromPolizas(items) {
    const list = Array.isArray(items) ? items : [];
    if (!list.length) return list;

    const cache = new Map();
    let topAsegurada = (aseguradaTopEl?.value || '').trim();

    // Consultar pólizas únicas en paralelo, con un máximo de 4 solicitudes.
    const unique = new Map();
    for (const item of list) {
      if (!item) continue;
      const poliza = String(item.numero_poliza || item.poliza || '').trim();
      const key = normalizePolicyLookupKey(poliza);
      if (key && !unique.has(key)) unique.set(key, poliza);
    }
    const entries = Array.from(unique.entries());
    let cursor = 0;
    await Promise.all(Array.from({ length: Math.min(4, entries.length) }, async () => {
      while (cursor < entries.length) {
        const [key, poliza] = entries[cursor++];
        cache.set(key, await fetchPolicyDataByPoliza(poliza));
      }
    }));

    for (const item of list) {
      if (!item) continue;
      if (!topAsegurada && String(item.asegurada || '').trim() !== '') {
        topAsegurada = String(item.asegurada || '').trim();
      }

      const poliza = String(item.numero_poliza || item.poliza || '').trim();
      const key = normalizePolicyLookupKey(poliza);
      if (!key) continue;

      const policyData = cache.get(key);
      if (!policyData) continue;

      applyPolicyDataToItem(item, policyData);
      if (!topAsegurada && String(policyData.asegurada || '').trim()) {
        topAsegurada = String(policyData.asegurada || '').trim();
      }
    }

    if (aseguradaTopEl && topAsegurada && !(aseguradaTopEl.value || '').trim()) {
      aseguradaTopEl.value = topAsegurada;
      syncAseguradaTopLock(true);
    }

    return list;
  }
  async function hydratePolicyDataForRow(index) {
    const item = extractedItems[index];
    if (!item) return;

    const poliza = String(item.numero_poliza || item.poliza || '').trim();
    if (!poliza) return;

    const policyData = await fetchPolicyDataByPoliza(poliza);
    if (!policyData) return;

    const changed = applyPolicyDataToItem(item, policyData);
    const asegurada = String(policyData.asegurada || '').trim();
    if (aseguradaTopEl && asegurada && !(aseguradaTopEl.value || '').trim()) {
      aseguradaTopEl.value = asegurada;
      syncAseguradaTopLock(true);
    }
    if (!changed) return;

    const ramoTd = getTd(index, 'ramo');
    if (ramoTd) {
      ramoTd.innerHTML = buildRamoSelect(item.ramo || '');
    }
    await populateProductsForRamo(index, item.ramo || '');
    fetchCommissionPct(index);
    scheduleAutoSave();
  }
  function computeSubPctFromImport(compImportStr, subImportStr) {
    const comp = parseNumber(compImportStr);
    const sub = parseNumber(subImportStr);
    if (!Number.isFinite(comp) || comp === 0 || !Number.isFinite(sub)) return '';
    return formatPctForInput((sub / comp) * 100);
  }
  function sumCommission(items) {
    let total = 0;
    (items || []).forEach(it => {
      const v = parseNumber(it.comision_compania_importe);
      if (Number.isFinite(v)) total += v;
    });
    return Number.isFinite(total) ? total.toFixed(2) : '';
  }

  function formatMoney(val) {
    const num = parseNumber(val);
    if (!Number.isFinite(num)) return (val || '');
    return num.toLocaleString('en-US', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
  }

  // Normalización de ítems
  // Helper: sumar días a fecha dd/mm/yyyy
  function addDaysToDateStr(dateStr, days) {
    const raw = (dateStr || '').toString().trim();
    if (!raw) return '';
    const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return '';
    const d = parseInt(m[1], 10);
    const mo = parseInt(m[2], 10) - 1;
    const y = parseInt(m[3], 10);
    const dt = new Date(y, mo, d);
    if (isNaN(dt.getTime())) return '';
    dt.setDate(dt.getDate() + (Number.isFinite(days) ? days : Number(days) || 0));
    const dd = String(dt.getDate()).padStart(2, '0');
    const mm = String(dt.getMonth() + 1).padStart(2, '0');
    const yyyy = dt.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function parseDMYDateStrict(value) {
    const raw = (value || '').toString().trim();
    const m = raw.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
    if (!m) return null;
    const day = Number(m[1]);
    const month = Number(m[2]);
    const year = Number(m[3]);
    const dt = new Date(year, month - 1, day);
    if (dt.getFullYear() !== year || (dt.getMonth() + 1) !== month || dt.getDate() !== day) return null;
    return dt;
  }

  function __genCuotaKey() {
    const a = Math.random().toString(36).slice(2, 10);
    const b = Date.now().toString(36);
    return `${b}-${a}`;
  }

  function ensureCuotaKey(cuota) {
    if (!cuota || typeof cuota !== 'object') return '';
    const k = (cuota.__key || '').toString().trim();
    if (k) {
      try {
        Object.defineProperty(cuota, '__key', { value: k, enumerable: false, configurable: true, writable: true });
      } catch (_) {}
      return k;
    }
    const nk = __genCuotaKey();
    try {
      Object.defineProperty(cuota, '__key', { value: nk, enumerable: false, configurable: true, writable: true });
    } catch (_) {
      cuota.__key = nk;
    }
    return nk;
  }

  function ensureCuotasKeys(cuotas) {
    if (!Array.isArray(cuotas)) return;
    cuotas.forEach(c => ensureCuotaKey(c));
  }

  function sortCuotasArrayInPlace(cuotas) {
    if (!Array.isArray(cuotas) || cuotas.length < 2) {
      ensureCuotasKeys(cuotas);
      return false;
    }
    ensureCuotasKeys(cuotas);
    const before = cuotas.map(c => c.__key).join('|');
    cuotas.sort(__compareCuotas);
    const after = cuotas.map(c => c.__key).join('|');
    return before !== after;
  }

  function __parseCuotaDateLoose(value) {
    const raw = (value || '').toString().trim();
    if (!raw) return null;
    const dmy = parseDMYDateStrict(raw.replace(/-/g, '/'));
    if (dmy) return dmy;
    const m = raw.match(/^(\d{4})[\/-](\d{1,2})[\/-](\d{1,2})$/);
    if (m) {
      const y = Number(m[1]);
      const mo = Number(m[2]);
      const d = Number(m[3]);
      const dt = new Date(y, mo - 1, d);
      if (dt.getFullYear() === y && (dt.getMonth() + 1) === mo && dt.getDate() === d) return dt;
    }
    return null;
  }

  function __cuotaSortKey(c) {
    const due = __parseCuotaDateLoose(c?.fecha_vencimiento || '');
    const cuponRaw = (c?.cupon || '').toString().trim();
    const digits = cuponRaw.replace(/[^\d]/g, '');
    const numeroRaw = (c?.numero_cuota ?? c?.numero ?? '').toString().trim();
    const numero = Number.isFinite(Number(numeroRaw)) ? Number(numeroRaw) : null;
    return {
      dueTs: due ? due.getTime() : null,
      numero,
      digits,
      cupon: cuponRaw.toLowerCase()
    };
  }

  function __compareCuotas(a, b) {
    const ka = __cuotaSortKey(a);
    const kb = __cuotaSortKey(b);
    if (ka.dueTs != null && kb.dueTs != null && ka.dueTs !== kb.dueTs) return ka.dueTs - kb.dueTs;
    if (ka.dueTs != null && kb.dueTs == null) return -1;
    if (ka.dueTs == null && kb.dueTs != null) return 1;
    if (ka.numero != null && kb.numero != null && ka.numero !== kb.numero) return ka.numero - kb.numero;
    if (ka.digits && kb.digits) {
      if (ka.digits.length !== kb.digits.length) return ka.digits.length - kb.digits.length;
      if (ka.digits !== kb.digits) return ka.digits < kb.digits ? -1 : 1;
    } else if (ka.digits && !kb.digits) {
      return -1;
    } else if (!ka.digits && kb.digits) {
      return 1;
    }
    if (ka.cupon !== kb.cupon) return ka.cupon < kb.cupon ? -1 : 1;
    return 0;
  }

  function getCuotaFileMapKey(rowIndex, cuota) {
    const k = ensureCuotaKey(cuota);
    return `${rowIndex}:${k}`;
  }

  function __splitCuotaFileMapKey(key) {
    const s = String(key || '');
    const pos = s.indexOf(':');
    if (pos < 0) return { rowIdx: NaN, cuotaKey: '' };
    const rowIdx = Number(s.slice(0, pos));
    const cuotaKey = s.slice(pos + 1);
    return { rowIdx, cuotaKey };
  }

  function sortCuotasInPlaceForRow(index) {
    if (!Number.isFinite(index) || !extractedItems[index]) return false;
    const cuotas = extractedItems[index].cuotas || [];
    if (!Array.isArray(cuotas) || cuotas.length < 2) return false;
    const changed = sortCuotasArrayInPlace(cuotas);
    if (changed) {
      syncFirstCuotaToRow(index);
      return true;
    }
    return false;
  }

  function addMonthsClamped(baseDate, monthsToAdd) {
    if (!(baseDate instanceof Date) || Number.isNaN(baseDate.getTime())) return null;
    const y = baseDate.getFullYear();
    const m = baseDate.getMonth();
    const d = baseDate.getDate();
    const targetMonthIdx = m + monthsToAdd;
    const targetYear = y + Math.floor(targetMonthIdx / 12);
    const normMonth = ((targetMonthIdx % 12) + 12) % 12;
    const maxDay = new Date(targetYear, normMonth + 1, 0).getDate();
    const finalDay = Math.min(d, maxDay);
    return new Date(targetYear, normMonth, finalDay);
  }

  function isSameDate(a, b) {
    return !!a && !!b
      && a.getFullYear() === b.getFullYear()
      && a.getMonth() === b.getMonth()
      && a.getDate() === b.getDate();
  }

  function formatDateToDMY(dateObj) {
    if (!(dateObj instanceof Date) || Number.isNaN(dateObj.getTime())) return '';
    const dd = String(dateObj.getDate()).padStart(2, '0');
    const mm = String(dateObj.getMonth() + 1).padStart(2, '0');
    const yyyy = dateObj.getFullYear();
    return `${dd}/${mm}/${yyyy}`;
  }

  function incrementLastNumericToken(value) {
    const raw = (value || '').toString().trim();
    if (!raw) return '';
    const m = raw.match(/^(.*?)(\d+)([^\d]*)$/);
    if (!m) return '';
    try {
      const next = (BigInt(m[2]) + 1n).toString().padStart(m[2].length, '0');
      return `${m[1]}${next}${m[3]}`;
    } catch (_) {
      return '';
    }
  }

  function inferNextCuotaDueDate(cuotas, item) {
    const sorted = Array.isArray(cuotas) ? cuotas.slice() : [];
    sortCuotasArrayInPlace(sorted);
    const last = sorted.length ? sorted[sorted.length - 1] : null;
    const prev = sorted.length > 1 ? sorted[sorted.length - 2] : null;

    let baseDate = __parseCuotaDateLoose(last?.fecha_vencimiento || '');
    if (!baseDate) {
      baseDate = __parseCuotaDateLoose(item?.fecha_vencimiento || item?.inicio_vigencia || '');
    }
    if (!baseDate) return '';

    let monthsStep = 1;
    const prevDate = __parseCuotaDateLoose(prev?.fecha_vencimiento || '');
    if (prevDate) {
      const diff = ((baseDate.getFullYear() - prevDate.getFullYear()) * 12)
        + (baseDate.getMonth() - prevDate.getMonth());
      if (Number.isFinite(diff) && diff > 0 && diff <= 12) {
        monthsStep = diff;
      }
    }

    const nextDate = addMonthsClamped(baseDate, monthsStep);
    return formatDateToDMY(nextDate);
  }

  function buildAutoNextCuota(index) {
    const item = extractedItems[index] || {};
    const cuotas = Array.isArray(item.cuotas) ? item.cuotas : [];
    const sorted = cuotas.slice();
    sortCuotasArrayInPlace(sorted);
    const last = sorted.length ? sorted[sorted.length - 1] : null;

    let numeroCuota = cuotas.length + 1;
    const lastNumeroRaw = (last?.numero_cuota ?? last?.numero ?? '').toString().trim();
    if (lastNumeroRaw && Number.isFinite(Number(lastNumeroRaw))) {
      numeroCuota = Number(lastNumeroRaw) + 1;
    }

    return {
      numero_cuota: numeroCuota,
      cupon: incrementLastNumericToken(last?.cupon || item.cupon || ''),
      factura: '',
      fecha_pago: '',
      importe: (last?.importe || item.importe || '').toString().trim(),
      fecha_vencimiento: inferNextCuotaDueDate(sorted, item),
      moneda: (last?.moneda || item.moneda || 'S/').toString().trim() || 'S/'
    };
  }

  function propagateCuotaDueDatesFrom(index, cuotaIdx) {
    if (!Number.isFinite(index) || !Number.isFinite(cuotaIdx)) return;
    const item = extractedItems[index];
    const cuotas = item?.cuotas;
    if (!Array.isArray(cuotas) || cuotaIdx < 0 || cuotaIdx >= cuotas.length) return;

    const currentDate = __parseCuotaDateLoose(cuotas[cuotaIdx]?.fecha_vencimiento || '');
    if (!currentDate) return;

    let stepMonths = 1;
    if (cuotaIdx > 0) {
      const prevDate = __parseCuotaDateLoose(cuotas[cuotaIdx - 1]?.fecha_vencimiento || '');
      if (prevDate) {
        const diff = ((currentDate.getFullYear() - prevDate.getFullYear()) * 12)
          + (currentDate.getMonth() - prevDate.getMonth());
        if (Number.isFinite(diff) && diff > 0 && diff <= 12) {
          stepMonths = diff;
        }
      }
    }

    let base = currentDate;
    for (let i = cuotaIdx + 1; i < cuotas.length; i += 1) {
      const nextDate = addMonthsClamped(base, stepMonths);
      if (!nextDate) break;
      cuotas[i].fecha_vencimiento = formatDateToDMY(nextDate);
      base = nextDate;
    }
  }

  function normalizeTipoVigenciaValue(value) {
    const raw = (value || '').toString().trim();
    if (!raw) return '';
    const upper = raw
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/\s+/g, ' ')
      .toUpperCase();
    if (upper === 'MENSUAL' || upper === 'DECLARACION MENSUAL') return 'DECLARACION MENSUAL';
    if (upper === 'TRIMESTRAL' || upper === 'PERIODICA') return 'PERIODICA';
    if (upper === 'ANUAL') return 'ANUAL';
    if (['NO RENOVABLE', 'EVENTUAL', 'FLOTANTE'].includes(upper)) return upper;
    return upper;
  }

  function detectTipoVigenciaByDates(inicioVigencia, finVigencia) {
    const start = parseDMYDateStrict(inicioVigencia);
    const end = parseDMYDateStrict(finVigencia);
    if (!start || !end) return '';
    const map = [
      { months: 1, tipo: 'DECLARACION MENSUAL' },
      { months: 3, tipo: 'PERIODICA' },
      { months: 12, tipo: 'ANUAL' }
    ];
    for (const candidate of map) {
      const until = addMonthsClamped(start, candidate.months);
      if (!until) continue;
      const untilMinusOne = new Date(until.getTime());
      untilMinusOne.setDate(untilMinusOne.getDate() - 1);
      if (isSameDate(end, until) || isSameDate(end, untilMinusOne)) {
        return candidate.tipo;
      }
    }
    return '';
  }

  function inferTipoVigenciaFromItems(items) {
    const tipos = new Set();
    (items || []).forEach((it) => {
      const tipo = detectTipoVigenciaByDates(it?.inicio_vigencia, it?.vencimiento);
      if (tipo) tipos.add(tipo);
    });
    if (!tipos.size) return '';
    if (tipos.size > 1) return '__MIXED__';
    return Array.from(tipos)[0] || '';
  }

  function syncTipoVigenciaTopFromDates(items) {
    if (!tipoVigenciaTopEl) return '';
    const current = normalizeTipoVigenciaValue(tipoVigenciaTopEl.value);
    if (tipoVigenciaManualOverride && current) {
      tipoVigenciaTopEl.value = current;
      return current;
    }
    const inferred = inferTipoVigenciaFromItems(items);
    if (!inferred || inferred === '__MIXED__') return inferred;
    tipoVigenciaTopEl.value = inferred;
    return inferred;
  }

  function resolveTipoVigenciaForSave(items) {
    if (tipoVigenciaManualOverride) {
      return normalizeTipoVigenciaValue(tipoVigenciaTopEl?.value || '');
    }
    const inferred = inferTipoVigenciaFromItems(items);
    if (inferred && inferred !== '__MIXED__' && tipoVigenciaTopEl) {
      tipoVigenciaTopEl.value = inferred;
    }
    return inferred;
  }

  if (tipoVigenciaTopEl) {
    tipoVigenciaTopEl.addEventListener('change', () => {
      const normalized = normalizeTipoVigenciaValue(tipoVigenciaTopEl.value);
      if (normalized) {
        tipoVigenciaManualOverride = true;
        tipoVigenciaTopEl.value = normalized;
      } else {
        tipoVigenciaManualOverride = false;
      }
    });
  }

  function normalizeItem(src) {
    const it = { ...src };
    const totalIgvVal = firstFilledValue(it.prima_comercial_igv, it.prima_total);
    const totalIgvNum = parseNumber(totalIgvVal);
    const comercialNum0 = parseNumber(it.prima_comercial);
    const netaNum0 = parseNumber(it.prima_neta);

    if (Number.isFinite(totalIgvNum) && totalIgvNum > 0) {
      const totalSeemsTooSmall = Number.isFinite(comercialNum0) && comercialNum0 > 0
        && (totalIgvNum < (comercialNum0 * 0.50) || (comercialNum0 >= 100 && totalIgvNum < 10));
      const totalSeemsTooBig = Number.isFinite(comercialNum0) && comercialNum0 > 0
        && (totalIgvNum > (comercialNum0 * 5));
      if (totalSeemsTooSmall) {
        // ignorar total/igv inválido (ej. TCEA 2.02) si ya tenemos prima_comercial grande
      } else if (totalSeemsTooBig) {
        // ignorar total/igv inválido (ej. TOTAL REMUNERACIONES) si ya tenemos prima_comercial grande
      } else {
      const comercialFromTotal = totalIgvNum / 1.18;
      const relErr = (Number.isFinite(comercialNum0) && comercialFromTotal > 0)
        ? (Math.abs(comercialNum0 - comercialFromTotal) / comercialFromTotal)
        : Infinity;
      if (!Number.isFinite(comercialNum0) || comercialNum0 <= 0 || relErr > 0.20) {
        it.prima_comercial = comercialFromTotal.toFixed(2);
        it.prima_neta = computePrimaNetaFromComercial(it.prima_comercial);
        it.prima_comercial_igv = totalIgvNum.toFixed(2);
        return normalizeFinancialSigns(it);
      }
      }
    }

    if (Number.isFinite(totalIgvNum) && totalIgvNum >= 100 && ((Number.isFinite(comercialNum0) && comercialNum0 < 10) || (Number.isFinite(netaNum0) && netaNum0 < 10))) {
      const comercialFromTotal = totalIgvNum / 1.18;
      it.prima_comercial = comercialFromTotal.toFixed(2);
      it.prima_neta = computePrimaNetaFromComercial(it.prima_comercial);
      it.prima_comercial_igv = totalIgvNum.toFixed(2);
      return normalizeFinancialSigns(it);
    }
    let comercial = asTrimmedString(it.prima_comercial);
    let neta = asTrimmedString(it.prima_neta);

    if (!comercial && neta !== '') {
      comercial = computePrimaComercialFromNeta(neta);
      it.prima_comercial = comercial;
    }
    if (comercial !== '') {
      it.prima_neta = computePrimaNetaFromComercial(comercial);
      if (!hasValue(it.prima_comercial_igv)) {
        it.prima_comercial_igv = computePrimaIGVFromComercial(comercial);
      }
    } else {
      if (!hasValue(it.prima_comercial_igv)) {
        it.prima_comercial_igv = '';
      }
    }

    // No rellenar factura ni fecha_pago automáticamente desde el PDF de póliza
    // Mantener ambos vacíos hasta que el usuario adjunte una cuota o los edite manualmente.

    // Regla de fechas (fallback):
    // - Si NO viene ultimo_dia_pago, usar Emisión + 15
    // - Si NO viene fecha_vencimiento, usar ultimo_dia_pago o Emisión + 15
    // if (it.fecha_emision) {
    //   const calcPago = addDaysToDateStr(it.fecha_emision, 15);
    //   if (!it.ultimo_dia_pago && calcPago) {
    //     it.ultimo_dia_pago = calcPago;
    //   }
    //   if (!it.fecha_vencimiento) {
    //     it.fecha_vencimiento = it.ultimo_dia_pago || calcPago || '';
    //   }
    // }

    // Si hay Inicio Vigencia pero NO Fin Vigencia, calcular Fin = Inicio + 3 meses
    if (it.inicio_vigencia && !String(it.vencimiento || '').trim()) {
      const calcFin = computeFinVigenciaTrimestral(it.inicio_vigencia);
      if (calcFin) it.vencimiento = calcFin;
    }

    if (!it.cuotas) it.cuotas = [];

    // Si viene el importe de comisión desde el PDF, inferir el % cuando esté vacío.
    // Esto permite que el UI tenga cálculo automático aun sin tabla de comisiones.
    const hasPctCC = it.comision_compania_pct !== undefined && it.comision_compania_pct !== null && String(it.comision_compania_pct).trim() !== '';
    const hasImpCC = it.comision_compania_importe !== undefined && it.comision_compania_importe !== null && String(it.comision_compania_importe).trim() !== '';
    setCompanyCommissionSource(it, hasImpCC ? 'extraido' : '');
    if (!hasPctCC && hasImpCC) {
      const pctCalc = computeCompanyPctFromImport(it.prima_neta || '', it.comision_compania_importe || '');
      if (pctCalc) it.comision_compania_pct = pctCalc;
    }

    const hasPctSA = it.comision_subagente_pct !== undefined && it.comision_subagente_pct !== null && String(it.comision_subagente_pct).trim() !== '';
    const hasImpSA = it.comision_subagente_importe !== undefined && it.comision_subagente_importe !== null && String(it.comision_subagente_importe).trim() !== '';
    if (!hasPctSA && hasImpSA && hasImpCC) {
      const pctSubCalc = computeSubPctFromImport(it.comision_compania_importe || '', it.comision_subagente_importe || '');
      if (pctSubCalc) it.comision_subagente_pct = pctSubCalc;
    }
    return normalizeFinancialSigns(it);
  }

  // Encabezado de la tabla
  function ensureHeader() {
    const thead = document.querySelector('#extractTable thead');
    if (!thead) return;
    const headers = Array.from(thead.querySelectorAll('th')).map(th => th.textContent.trim().toLowerCase()); 
    const hasRamo = headers.includes('ramo');
    const hasProducto = headers.includes('producto');
    const hasCia = headers.includes('cía') || headers.includes('cia') || headers.includes('aseguradora');
    const hasPrimaNeta = headers.includes('prima neta');
    const hasAcciones = headers.includes('acciones');
    const expectedCount = 21; // + Factura y Fecha Pago
    if (!hasRamo || !hasProducto || !hasCia || !hasPrimaNeta || !hasAcciones || headers.length !== expectedCount) {
      thead.innerHTML = `
        <tr>
          <th>Póliza</th>
          <th>Proforma/Recibo</th>
          <th>Fecha Emisión</th>
          <th>Fecha Vencimiento</th>
          <th>Asegurado</th>
          <th>Cía</th>
          <th class="ramo-col">Ramo</th>
          <th>Producto</th>
          <th>Moneda</th>
          <th>Inicio Vigencia</th>
          <th>Fin Vigencia</th>
          <th>Prima Neta</th>
          <th>Prima Comercial</th>
          <th>Prima + IGV</th>
          <th>% Comisión Cía</th>
          <th>Imp. Comisión Cía</th>
          <th>% Comisión Sub Agente</th>
          <th>Imp. Comisión Sub Agente</th>
          <th>Factura</th>
          <th>Fecha Pago</th>
          <th class="actions-col">Acciones</th>
        </tr>
      `;
    }
  }
  ensureHeader();

  // Cachear aseguradoras cuando no exista el select global
  let issuerOptionsCache = null;
  async function ensureIssuerOptionsLoaded() {
    if (issuerOptionsCache && issuerOptionsCache.length) return issuerOptionsCache;
    if (issuerEl && issuerEl.options && issuerEl.options.length) {
      const opts = [];
      for (let i = 0; i < issuerEl.options.length; i++) {
        const o = issuerEl.options[i];
        const val = (o.value || '').trim();
        const txt = (o.text || '').trim();
        const isAutoDetect = (!val) && txt.toLowerCase().includes('auto') && txt.toLowerCase().includes('detectar');
        if (isAutoDetect || !txt) continue;
        const useVal = val || txt.toLowerCase();
        opts.push({ value: useVal, text: txt });
      }
      issuerOptionsCache = opts;
      return issuerOptionsCache;
    }
    try {
      const res = await fetch('/api/aseguradoras', { credentials: 'same-origin' });
      const body = await res.json();
      const rows = body?.rows || [];
      issuerOptionsCache = rows
        .map(a => {
          const text = (a.nombre_corto || a.nombre || '').trim();
          const val = (a.slug || '').trim() || text.toLowerCase();
          return { value: val, text };
        })
        .filter(x => !!x.text);
    } catch (err) {
      console.warn('Error cargando aseguradoras:', err);
      issuerOptionsCache = [];
    }
    return issuerOptionsCache;
  }

  // Opciones de aseguradora desde el select global
  function getIssuerOptions() {
    if (issuerOptionsCache && issuerOptionsCache.length) return issuerOptionsCache.slice();
    if (!issuerEl) return [];
    const opts = [];
    for (let i = 0; i < issuerEl.options.length; i++) {
      const o = issuerEl.options[i];
      const val = (o.value || '').trim();
      const txt = (o.text || '').trim();
      const isAutoDetect = (!val) && txt.toLowerCase().includes('auto') && txt.toLowerCase().includes('detectar');
      if (isAutoDetect) continue; // omitir "Auto (Detectar)"
      const useVal = val || txt.toLowerCase();
      if (!txt) continue;
      opts.push({ value: useVal, text: txt });
    }
    issuerOptionsCache = opts.slice();
    return issuerOptionsCache.slice();
  }

  function buildIssuerSelect(selectedVal) {
    const opts = getIssuerOptions();
    const optionsHtml = ['<option value="">Selecciona...</option>'].concat(
      opts.map(o => `<option value="${o.value}" ${o.value === (selectedVal || '').trim() ? 'selected' : ''}>${o.text}</option>`)
    ).join('');
    return `<select class="form-select form-select-sm issuer-row">${optionsHtml}</select>`;
  }

  function findIssuerValueByText(label) {
    const opts = getIssuerOptions();
    const t = (label || '').toString().trim().toLowerCase();
    if (!t) return '';
    const eq = opts.find(o => (o.text || '').toString().trim().toLowerCase() === t);
    if (eq) return eq.value;
    const inc = opts.find(o => {
      const tt = (o.text || '').toString().trim().toLowerCase();
      return tt.includes(t) || t.includes(tt);
    });
    if (inc) return inc.value;
    return t;
  }

  function __pickLPVVariant(txt) {
    const t = (txt || '').toString().toLowerCase();
    if (t.includes('eps') || t.includes('entidad prestadora') || t.includes('salud') || t.includes('lpeps')) return 'lpv-eps';
    if (t.includes('vida') && t.includes('ley')) return 'lpv-pension';
    if (t.includes('vida')) return 'lpv-vida';
    if (t.includes('pension') || t.includes('pensión')) return 'lpv-pension';
    return 'positiva';
  }
  function __pickCrecerVariant(txt) {
    const t = (txt || '').toString().toLowerCase();
    return 'crecer';
  }
  function __preferIssuer(val, label) {
    const opts = getIssuerOptions();
    const v = (val || '').trim();
    if (v && opts.some(o => o.value === v)) return v;
    const l = (label || '').trim();
    if (l) {
      const byText = opts.find(o => (o.text || '').toLowerCase() === l.toLowerCase());
      if (byText) return byText.value;
      const inc = opts.find(o => (o.text || '').toLowerCase().includes(l.toLowerCase()));
      if (inc) return inc.value;
    }
    return v || '';
  }
  function __normIssuerText(text) {
    const s = (text || '').toString().toLowerCase();
    try {
      return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '');
    } catch (e) {
      return s;
    }
  }
  function __hasToken(normText, token) {
    const t = __normIssuerText(normText);
    const re = new RegExp(`(^|[^a-z0-9])${token}([^a-z0-9]|$)`);
    return re.test(t);
  }
  function __detectIssuerSlug(text) {
    const t = (text || '').toString().toLowerCase();
    if (!t) return '';
    if (__hasToken(t, 'rimac')) return 'rimac';
    if (t.includes('hdi')) return 'hdi';
    if (t.includes('ohio')) return 'ohio';
    if (t.includes('qualitas') || t.includes('quálitas')) return 'qualitas';
    if (t.includes('avla')) return 'avla';
    if (t.includes('grandia') && t.includes('eps')) return 'grandia-eps';
    if (t.includes('crecer')) return __pickCrecerVariant(t);
    // Priorizar sanitas por encima del caso genérico "EPS"
    if (t.includes('sanitas')) return 'sanitas';
    if (t.includes('mapfre')) return 'mapfre';
    if (t.includes('pacifico') || t.includes('pacífico')) return 'pacifico';
    // Positiva/LPV: evitar heurísticas genéricas como "salud"/"eps"/"vida" (causan falsos positivos)
    if (t.includes('la positiva') || t.includes('positiva') || t.includes('lpv') || t.includes('lpeps')) return __pickLPVVariant(t);
    if (t.includes('protecta') || t.includes('proctecta')) return 'proctecta';
    return '';
  }
  function __inferIssuerForItem(item) {
    const hay = [
      item.cia, item.aseguradora, item.asegurado, item.asegurada, item.colectivo_asegurado,
      item.producto, item.ramos_producto, item.ramo
    ].filter(Boolean).join(' | ');
    const slug = __detectIssuerSlug(hay);
    if (slug) return __preferIssuer(slug, slug);
    const t = hay.toLowerCase();
    const opts = getIssuerOptions();
    const inc = opts.find(o => (o.text || '').toLowerCase() && t.includes((o.text || '').toLowerCase()));
    return inc ? inc.value : '';
  }

  // NUEVO: helper para generar botones de acción por fila
  function buildActions(index) {
    const item = extractedItems[index] || {};
    const cuotas = item.cuotas || [];
    const hasCuotas = cuotas.length > 0;
    const hasMultipleCuotas = cuotas.length > 1;

    function buildSingleCuotaCard(c, ci) {
      const k = getCuotaFileMapKey(index, c);
      const f = cuotaFacturaFileMap.get(k);
      const has = !!f;
      const nm = f ? (f.name || '') : '';
      return `
        <div class="cuota-row border rounded p-2 mb-2" data-cuota-index="${ci}">
          <div class="pane-fields mb-2">
            <div class="field">
              <label class="form-label small mb-1">CUPON</label>
              <input type="text" class="form-control form-control-sm cuota-cupon" data-index="${index}" data-cuota-index="${ci}" value="${c.cupon || ''}" placeholder="115441271">
            </div>
            <div class="field">
              <label class="form-label small mb-1">VENCIMIENTO</label>
              <input type="text" class="form-control form-control-sm cuota-vencimiento" data-index="${index}" data-cuota-index="${ci}" value="${c.fecha_vencimiento || ''}" placeholder="dd/mm/aaaa">
            </div>
            <div class="field">
              <label class="form-label small mb-1">IMPORTE</label>
              <input type="text" class="form-control form-control-sm cuota-importe" data-index="${index}" data-cuota-index="${ci}" value="${c.importe || ''}" placeholder="0.00">
            </div>
          </div>
          <div class="pane-fields mb-2">
            <div class="field">
              <label class="form-label small mb-1">FACTURA</label>
              <input type="text" class="form-control form-control-sm cuota-factura" data-index="${index}" data-cuota-index="${ci}" value="${c.factura || ''}" placeholder="F123-00000000">
            </div>
            <div class="field">
              <label class="form-label small mb-1">FECHA PAGO</label>
              <input type="text" class="form-control form-control-sm cuota-fecha" data-index="${index}" data-cuota-index="${ci}" value="${c.fecha_pago || ''}" placeholder="dd/mm/aaaa">
            </div>
            <div class="field">
              <label class="form-label small mb-1">ARCHIVO</label>
              <div class="cuota-file-drop ${has ? 'has-file' : ''}" data-index="${index}" data-cuota-index="${ci}">
                <div class="cuota-file-name text-truncate" title="${nm}">${nm || 'Adjuntar factura'}</div>
                <div class="cuota-file-actions">
                  <button type="button" class="btn btn-sm btn-outline-secondary cuota-file-view" data-index="${index}" data-cuota-index="${ci}" ${has ? '' : 'disabled'}>
                    <i class="bi bi-eye"></i>
                  </button>
                  <button type="button" class="btn btn-sm btn-outline-danger cuota-file-remove" data-index="${index}" data-cuota-index="${ci}" ${has ? '' : 'disabled'}>
                    <i class="bi bi-x-lg"></i>
                  </button>
                </div>
              </div>
              <input type="file" class="d-none cuota-file-input" data-index="${index}" data-cuota-index="${ci}" accept=".pdf,image/*">
            </div>
          </div>
          <div class="d-flex justify-content-end">
            <button type="button" class="btn btn-sm btn-outline-danger action-remove-cuota" data-index="${index}" data-cuota-index="${ci}">Eliminar</button>
          </div>
        </div>
      `;
    }

    function buildCuotaTableRow(c, ci) {
      const k = getCuotaFileMapKey(index, c);
      const f = cuotaFacturaFileMap.get(k);
      const has = !!f;
      const nm = f ? (f.name || '') : '';
      const zebra = ci % 2 === 1 ? ' ct-zebra' : '';
      return `
        <div class="ct-tr cuota-table-row${zebra}" data-cuota-index="${ci}">
          <div class="ct-td cuota-table-cell cell-cupon" style="--col:#be185d;">
            <span class="cuota-row-n">#${ci + 1}</span>
            <input type="text" class="form-control form-control-sm cuota-cupon" data-index="${index}" data-cuota-index="${ci}" value="${c.cupon || ''}" placeholder="Cupón">
          </div>
          <div class="ct-td cuota-table-cell cell-venc">
            <input type="text" class="form-control form-control-sm cuota-vencimiento" data-index="${index}" data-cuota-index="${ci}" value="${c.fecha_vencimiento || ''}" placeholder="dd/mm/aaaa" inputmode="numeric">
          </div>
          <div class="ct-td cuota-table-cell cell-importe">
            <input type="text" class="form-control form-control-sm cuota-importe" data-index="${index}" data-cuota-index="${ci}" value="${c.importe || ''}" placeholder="0.00" inputmode="decimal">
          </div>
          <div class="ct-td cuota-table-cell cell-factura">
            <input type="text" class="form-control form-control-sm cuota-factura" data-index="${index}" data-cuota-index="${ci}" value="${c.factura || ''}" placeholder="Factura">
          </div>
          <div class="ct-td cuota-table-cell cell-fpago">
            <input type="text" class="form-control form-control-sm cuota-fecha" data-index="${index}" data-cuota-index="${ci}" value="${c.fecha_pago || ''}" placeholder="dd/mm/aaaa" inputmode="numeric">
          </div>
          <div class="ct-td cuota-table-cell cell-archivo">
            <div class="cuota-file-drop ${has ? 'has-file' : ''}" data-index="${index}" data-cuota-index="${ci}" title="${nm || 'Clic para adjuntar factura'}">
              <div class="cuota-file-name text-truncate" title="${nm}">${nm || 'Adjuntar'}</div>
              <div class="cuota-file-actions">
                <button type="button" class="btn btn-sm btn-outline-secondary cuota-file-view" data-index="${index}" data-cuota-index="${ci}" ${has ? '' : 'disabled'}><i class="bi bi-eye"></i></button>
                <button type="button" class="btn btn-sm btn-outline-danger cuota-file-remove" data-index="${index}" data-cuota-index="${ci}" ${has ? '' : 'disabled'}><i class="bi bi-x-lg"></i></button>
              </div>
            </div>
            <input type="file" class="d-none cuota-file-input" data-index="${index}" data-cuota-index="${ci}" accept=".pdf,image/*">
          </div>
          <div class="ct-td cuota-table-cell cell-accion">
            <button type="button" class="btn btn-sm btn-outline-danger action-remove-cuota cuota-del-btn" data-index="${index}" data-cuota-index="${ci}" title="Eliminar cuota">
              <i class="bi bi-trash3"></i>
            </button>
          </div>
        </div>
      `;
    }

    let cuotasHtml = '';
    if (cuotas.length > 0) {
      if (hasMultipleCuotas) {
        const bodyRows = cuotas.map((c, ci) => buildCuotaTableRow(c, ci)).join('');
        cuotasHtml = `
          <div class="cuotas-table-wrap">
            <div class="cuotas-table-title">
              <i class="bi bi-receipt-cutoff"></i>
              <span>Listado de Cuotas</span>
              <span class="cuotas-table-count">${cuotas.length} cuota${cuotas.length !== 1 ? 's' : ''}</span>
            </div>
            <div class="cuotas-table">
              <div class="ct-thead">
                <div class="ct-tr">
                  <div class="ct-th th-cupon"><span class="th-bar"></span>CUPÓN</div>
                  <div class="ct-th th-venc">VENCIMIENTO</div>
                  <div class="ct-th th-importe">IMPORTE</div>
                  <div class="ct-th th-factura">FACTURA</div>
                  <div class="ct-th th-fpago">FECHA PAGO</div>
                  <div class="ct-th th-archivo">ARCHIVO</div>
                  <div class="ct-th th-accion"></div>
                </div>
              </div>
              <div class="ct-tbody">
                ${bodyRows}
              </div>
            </div>
          </div>
        `;
      } else {
        cuotasHtml = cuotas.map((c, ci) => buildSingleCuotaCard(c, ci)).join('');
      }
    }

    return `
      <div class="actions-pane" data-index="${index}">
        ${canUseExtraFields() ? `
        <!-- SECCIÓN EXPANDIBLE: CAMPOS ADICIONALES (Flete, FOB, etc.) -->
        <div class="extra-fields-pane${expandedRows.has(index) ? ' open' : ''}">
          <div class="extra-fields-inner">
            <div class="extra-fields-title">
              <i class="bi bi-grid-3x2-gap"></i>
              <span>Campos Adicionales</span>
            </div>
            <div class="extra-fields-grid">
              <div class="field">
                <label class="form-label">Flete</label>
                <input type="text" class="form-control form-control-sm extra-flete" data-index="${index}" value="${item.flete || ''}" placeholder="0.00" inputmode="decimal">
              </div>
              <div class="field">
                <label class="form-label">FOB</label>
                <input type="text" class="form-control form-control-sm extra-fob" data-index="${index}" value="${item.fob || ''}" placeholder="0.00" inputmode="decimal">
              </div>
              <div class="field">
                <label class="form-label">Sobreseguro</label>
                <input type="text" class="form-control form-control-sm extra-sobreseguro" data-index="${index}" value="${item.sobreseguro || ''}" placeholder="0.00" inputmode="decimal">
              </div>
              <div class="field">
                <label class="form-label">N° Factura Mercaderia</label>
                <input type="text" class="form-control form-control-sm extra-nro-factura" data-index="${index}" value="${item.nro_factura || ''}" placeholder="F001-0000001">
              </div>
              <div class="field">
                <label class="form-label">IP / IPL / IPF</label>
                <input type="text" class="form-control form-control-sm extra-ip" data-index="${index}" value="${item.ip_ipl_ipf || ''}" placeholder="IP / IPL / IPF">
              </div>
              <div class="field">
                <label class="form-label">Origen</label>
                <input type="text" class="form-control form-control-sm extra-origen" data-index="${index}" value="${item.origen || ''}" placeholder="Ciudad / País de origen">
              </div>
              <div class="field">
                <label class="form-label">Destino</label>
                <input type="text" class="form-control form-control-sm extra-destino" data-index="${index}" value="${item.destino || ''}" placeholder="Ciudad / País de destino">
              </div>
              <div class="field">
                <label class="form-label">ETD</label>
                <input type="text" class="form-control form-control-sm extra-etd" data-index="${index}" value="${item.etd || ''}" placeholder="dd/mm/aaaa">
              </div>
              <div class="field">
                <label class="form-label">DESDE</label>
                <input type="text" class="form-control form-control-sm extra-eta" data-index="${index}" value="${item.eta || ''}" placeholder="dd/mm/aaaa">
              </div>
              <div class="field">
                <label class="form-label">Proveedor</label>
                <input type="text" class="form-control form-control-sm extra-proveedor" data-index="${index}" value="${item.proveedor || ''}" placeholder="Nombre del proveedor">
              </div>
              <div class="field">
                <label class="form-label">Ruta</label>
                <input type="text" class="form-control form-control-sm extra-ruta" data-index="${index}" value="${item.ruta || ''}" placeholder="Ruta de transporte">
              </div>
              <div class="field">
                <label class="form-label">Puerto de Embarque</label>
                <input type="text" class="form-control form-control-sm extra-puerto" data-index="${index}" value="${item.puerto_embarque || ''}" placeholder="Puerto / Aeropuerto">
              </div>
              <div class="field">
                <label class="form-label">Embalaje</label>
                <input type="text" class="form-control form-control-sm extra-embalaje" data-index="${index}" value="${item.embalaje || ''}" placeholder="Cajas, Pallets, Contenedor...">
              </div>
              <div class="field">
                <label class="form-label">Certificado</label>
                <input type="text" class="form-control form-control-sm extra-certificado" data-index="${index}" value="${item.certificado || ''}" placeholder="Ej. 3909">
              </div>
              <div class="field field-span-3">
                <label class="form-label">Descripción</label>
                <input type="text" class="form-control form-control-sm extra-descripcion" data-index="${index}" value="${item.descripcion || ''}" placeholder="Descripción adicional, mercancía, detalle...">
              </div>
            </div>
          </div>
        </div>
        ` : ''}

        ${!hasCuotas ? `
          <div class="drop-facturas mb-2" data-index="${index}">Haz clic para seleccionar o arrastra la factura aquí</div>
          <input type="file" class="d-none input-facturas" data-index="${index}" accept=".pdf,image/*" multiple>
          <div class="d-flex align-items-center justify-content-between mb-2">
            <div class="small text-muted">Archivos adjuntos</div>
            <span class="badge text-bg-secondary facturas-count">0</span>
          </div>
          <div class="list-facturas"></div>
          <div class="pane-fields pane-fields-2 mb-2">
            <div class="field">
              <label class="form-label small mb-1">FACTURA</label>
              <input type="text" class="form-control form-control-sm pane-factura" data-index="${index}" value="${item.factura || ''}" placeholder="F003-00000000">
            </div>
            <div class="field">
              <label class="form-label small mb-1">FECHA PAGO</label>
              <input type="text" class="form-control form-control-sm pane-fecha" data-index="${index}" value="${item.fecha_pago || ''}" placeholder="dd/mm/aaaa">
            </div>
          </div>
        ` : (hasMultipleCuotas ? `
          <div class="pane-cuotas-hint mb-2">Cuotas múltiples: completa Factura y Fecha Pago en cada cuota.</div>
        ` : '')}

        <div class="cuotas-list" data-index="${index}">
          ${cuotasHtml}
        </div>

        <div class="top-row mt-2 d-flex justify-content-between align-items-center gap-2 flex-wrap">
          <div class="d-flex gap-2 flex-wrap">
            <button type="button" class="btn btn-sm btn-outline-primary action-add-cuota" data-index="${index}">+ Agregar Cuota</button>
            ${hasMultipleCuotas ? `<button type="button" class="btn btn-sm btn-outline-warning action-remove-all-cuotas" data-index="${index}">Eliminar Cupones</button>` : ''}
          </div>
          <button type="button" class="btn btn-sm btn-outline-danger action-remove" data-index="${index}">Eliminar Fila</button>
        </div>
      </div>
    `;
  }

  // Renderizado
  function render(items) {
    ensureHeader();
    finVigenciaManualOverrides.clear();
    console.log('[render] fechas', items.map(it => ({
      //ultimo_dia_pago: it.ultimo_dia_pago,
      fecha_vencimiento: it.fecha_vencimiento,
      vencimiento: it.vencimiento
    })));
    const formaPagoTop = (tipoPagoTopEl?.value || '').trim();
    const estadoTop = (estadoTopEl?.value || '').trim();
    // const ramoProductoTop = (ramoProductoTopEl?.value || '').trim(); // ELIMINADO
    const aseguradaTop = (aseguradaTopEl?.value || '').trim();
    const motivoTop = (motivoTopEl?.value || '').trim();
    const nroOpTop = (nroOperacionTopEl?.value || '').trim(); // NUEVO: Nro Operación
    const issuerText = issuerEl?.options?.[issuerEl.selectedIndex]?.text || (issuerEl?.value || '');

    syncAseguradaTopToItems(items);
    syncMotivoTopToItems(items);

    // NUEVO: asegurar que 'ramo' sea vacío si no coincide con las abreviaciones disponibles
    const abbrs = (window.ramosAbbrs || []).map(s => (s || '').trim());
    items.forEach(it => {
      const r = (it.ramo || '').trim();
      if (r && !abbrs.includes(r)) {
        it.ramo = __mapRamoToAbbr(r, abbrs) || '';
      }
    });

    items.forEach(it => {
      if (formaPagoTop) it.forma_pago = formaPagoTop;
      if (estadoTop) it.estado = estadoTop;
      // if (ramoProductoTop && (!it.ramos_producto || it.ramos_producto.trim() === '')) {
      //   it.ramos_producto = ramoProductoTop;
      // }
      if (aseguradaTop && (!it.asegurada || it.asegurada.trim() === '')) {
        it.asegurada = aseguradaTop;
      }
      if (nroOpTop && (!it.nro || it.nro.trim() === '')) {
        it.nro = nroOpTop;
      }
      // no forzamos cia desde un select global eliminado

      // NUEVO: asegurar 'asegurado' desde 'colectivo_asegurado'
      if (it.colectivo_asegurado && !it.asegurado) {
        it.asegurado = it.colectivo_asegurado;
      }

      // REMOVIDO: 'vencimiento' ↔ 'fecha_vencimiento'
      // (no se rellenan mutuamente)
    });

    syncTipoVigenciaTopFromDates(items);

    // Toggle clase single-mode / multiple-mode en la tabla
    // Si hay 1 solo ítem → Motivo por fila no es necesario (ocultar TD6)
    // Si hay 2+ ítems → modo MÚLTIPLES / INCLUSIÓN → mostrar Motivo por fila
    (function toggleSingleMultipleMode(count) {
      try {
        const tbl = document.getElementById('extractTable');
        if (!tbl) return;
        const isSingle = (count || 0) <= 1;
        tbl.classList.toggle('single-mode', isSingle);
        tbl.classList.toggle('multiple-mode', !isSingle);
        // También en thead th:nth-child(6) — lo controla el CSS
      } catch (e) { /* ignore */ }
    })(items.length);

    tbody.innerHTML = '';
    items.forEach((it, idx) => {
      const totalVal = firstFilledValue(it.prima_comercial_igv, it.prima_total, it.monto);
      if (!isNeteoOrSinPrima(it)) {
        if (!hasValue(it.prima_comercial) && hasValue(totalVal)) {
          const comercial = computePrimaComercialFromTotal(totalVal);
          if (comercial !== '') {
            it.prima_comercial = comercial;
            it.prima_neta = computePrimaNetaFromComercial(comercial);
          }
        }
      } else {
        if (!hasValue(it.prima_neta)) it.prima_neta = 0;
        if (!hasValue(it.prima_comercial)) it.prima_comercial = 0;
        if (!hasValue(it.prima_comercial_igv)) it.prima_comercial_igv = 0;
        if (!hasValue(it.prima_total)) it.prima_total = 0;
        if (!hasValue(it.monto)) it.monto = 0;
      }
      if (it.moneda) {
        it.moneda = mapCurrencySymbol(it.moneda);
      } else {
        it.moneda = 'S/';
      }

      if (it.cuotas) sortCuotasArrayInPlace(it.cuotas);

      // Sync factura/fecha_pago from first cuota if available
      if (it.cuotas && it.cuotas.length > 0) {
        it.factura = it.cuotas[0].factura || '';
        it.fecha_pago = it.cuotas[0].fecha_pago || '';
      }

      const tr = document.createElement('tr');
      let inferredVal = it.cia_value || findIssuerValueByText(it.cia || '');
      if (!inferredVal) {
        const guessed = __inferIssuerForItem(it);
        if (guessed) {
          it.cia_value = guessed;
          const optG = getIssuerOptions().find(o => o.value === guessed);
          it.cia = optG ? optG.text : (it.cia || '');
          inferredVal = guessed;
        }
      }
      const issuerDefaultVal = inferredVal || '';
      const issuerSelHtml = buildIssuerSelect(issuerDefaultVal);
      const monedaVal = (it.moneda || 'S/').trim();
      const monedaSelHtml = `
        <select class="form-select form-select-sm moneda-select" data-index="${idx}">
          <option value="S/" ${monedaVal === 'S/' ? 'selected' : ''}>S/</option>
          <option value="US$" ${monedaVal === 'US$' ? 'selected' : ''}>US$</option>
        </select>
      `;
      tr.innerHTML = `
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="numero_poliza">
          ${it.numero_poliza || ''}
        </td>
        <td contenteditable="true" class="editable d-flex align-items-center gap-2" data-index="${idx}" data-field="recibo">
          <span class="flex-grow-1">${it.recibo || ''}</span>
          <button type="button" class="btn btn-sm btn-outline-secondary act-find-pdf" data-index="${idx}" title="Buscar en PDF"><i class="bi bi-search"></i></button>
        </td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="fecha_emision">${it.fecha_emision || ''}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="fecha_vencimiento">${it.fecha_vencimiento || ''}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="colectivo_asegurado">${it.colectivo_asegurado || ''}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="motivo">${it.motivo || ''}</td>
        <td data-index="${idx}" data-field="cia">${issuerSelHtml}</td>
        <td class="ramo-col" data-index="${idx}" data-field="ramo">${buildRamoSelect(it.ramo || '')}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="ramos_producto">${it.ramos_producto || ''}</td>
        <td data-index="${idx}" data-field="moneda">${monedaSelHtml}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="inicio_vigencia">${it.inicio_vigencia || ''}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="vencimiento">${it.vencimiento || ''}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="prima_neta">${formatMoney(firstFilledValue(it.prima_neta))}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="prima_comercial">${formatMoney(firstFilledValue(it.prima_comercial))}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="prima_comercial_igv">${formatMoney(firstFilledValue(it.prima_comercial_igv, it.prima_total, it.monto))}</td>
        <td data-index="${idx}" data-field="comision_compania_pct">
          <input type="number" step="0.01" class="form-control form-control-sm pct-comp" value="${firstFilledValue(it.comision_compania_pct)}">
        </td>
        <td data-index="${idx}" data-field="comision_compania_importe">
          <input type="number" step="0.01" class="form-control form-control-sm imp-comp" value="${firstFilledValue(it.comision_compania_importe)}">
        </td>
        <td data-index="${idx}" data-field="comision_subagente_pct">
          <input type="number" step="0.01" min="0" max="100" class="form-control form-control-sm pct-sub" value="${firstFilledValue(it.comision_subagente_pct)}">
        </td>
        <td data-index="${idx}" data-field="comision_subagente_importe">
          <div class="imp-sub-wrapper">
            <input type="number" step="0.01" class="form-control form-control-sm imp-sub" value="${firstFilledValue(it.comision_subagente_importe)}">
          </div>
          ${canUseExtraFields() ? `
          <button type="button" class="btn-ver-mas${expandedRows.has(idx) ? ' expanded' : ''}" data-index="${idx}" title="Mostrar / ocultar campos adicionales">
            <i class="bi bi-chevron-down"></i>
            <span>${expandedRows.has(idx) ? 'Ver menos' : 'Ver más'}</span>
          </button>
          ` : ''}
        </td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="factura">${it.factura || ''}</td>
        <td contenteditable="true" class="editable" data-index="${idx}" data-field="fecha_pago">${it.fecha_pago || ''}</td>
        <td class="actions-col">
          ${buildActions(idx)}
        </td>
      `;
      // Persist default Cía en el modelo si no está
      if (!it.cia_value && issuerDefaultVal) {
        it.cia_value = issuerDefaultVal;
        const opt = getIssuerOptions().find(o => o.value === issuerDefaultVal);
        it.cia = opt ? opt.text : (it.cia || '');
      }
      tbody.appendChild(tr);
      const badge = tr.querySelector('.facturas-count');
      if (badge) {
        const cnt = (rowFacturasMap.get(idx) || []).length;
        badge.textContent = String(cnt);
      }
      const listEl = tr.querySelector('.list-facturas');
      if (listEl) {
        const arr = rowFacturasMap.get(idx) || [];
        listEl.innerHTML = arr.length ? ('<ul class="list-unstyled mb-0">' + arr.map((f, i) => {
          const name = f.name || 'archivo.pdf';
          return `<li class="d-flex align-items-center justify-content-between mb-1">
            <span class="text-truncate" style="max-width:220px;" title="${name}">${name}</span>
            <span class="d-flex gap-2">
              <button type="button" class="btn btn-sm btn-outline-secondary p-0 px-2 act-view-file" data-index="${idx}" data-file="${i}"><i class="bi bi-eye"></i></button>
              <button type="button" class="btn btn-sm btn-link text-danger p-0 border-0 act-remove-file" data-index="${idx}" data-file="${i}"><i class="bi bi-x-circle"></i></button>
            </span>
          </li>`;
        }).join('') + '</ul>') : '<span class="text-muted small">Sin archivos de cuota.</span>';
      }
      const pf = tr.querySelector('.pane-factura');
      if (pf) pf.value = it.factura || '';
      const pfp = tr.querySelector('.pane-fecha');
      if (pfp) pfp.value = it.fecha_pago || '';
      // Campo de fecha vencimiento se gestiona desde la tabla (no en el panel de cuota)
    });

    // Vincular cambio de Cía por fila
    Array.from(tbody.querySelectorAll('tr')).forEach((tr, idx) => {
      const sel = tr.querySelector('.issuer-row');
      if (!sel) return;
      sel.addEventListener('change', async (e) => {
        const val = (e.target.value || '').trim();
        const opts = getIssuerOptions();
        const found = opts.find(o => o.value === val);
        const label = found ? found.text : '';
        if (extractedItems[idx]) {
          extractedItems[idx].cia_value = val;
          extractedItems[idx].cia = label || val;
          try { await fetchCommissionPct(idx); } catch (e) {}
        }
        if (__normIssuerValue(val) === 'grandia-eps' || __normIssuerValue(val).includes('grandia')) {
          const emision = (extractedItems[idx]?.fecha_emision || '').toString().trim();
          const calc = addDaysToDateStr(emision, 15);
          if (extractedItems[idx]) {
            extractedItems[idx].fecha_vencimiento = calc || '';
            extractedItems[idx].ultimo_dia_pago = calc || '';
          }
          const fvTd = getTd(idx, 'fecha_vencimiento');
          if (fvTd) fvTd.textContent = calc || '';
        }
      });
    });
    // Vincular cambio de Moneda por fila
    Array.from(tbody.querySelectorAll('tr')).forEach((tr, idx) => {
      const selMon = tr.querySelector('.moneda-select');
      if (!selMon) return;
      selMon.addEventListener('change', (e) => {
        const val = (e.target.value || '').trim();
        if (extractedItems[idx]) {
          extractedItems[idx].moneda = val;
        }
        scheduleAutoSave();
      });
    });

    if (btnSave) {
      btnSave.disabled = items.length === 0;
    }
    if (hint) hint.textContent = items.length ? `Se extrajeron ${items.length} ítem(s). Revisa y guarda.` : 'Sube un PDF para ver información.';
    const total = sumCommission(items);
    if (impComCompaniaEl) impComCompaniaEl.value = items.length ? total : '';
  }

  // NUEVO: Función para buscar % comisión en BD
  async function fetchCommissionPct(index) {
    const item = extractedItems[index];
    if (!item) return;

    // Determinar Cía por fila (ya no dependemos de un select global)
    const cia = (item.cia_value || '').trim() || findIssuerValueByText(item.cia || '');
    const ramo = item.ramo || '';
    const producto = item.ramos_producto || '';

    // Si no hay cia o no hay ni ramo ni producto, no podemos buscar
    if (!cia || (!ramo && !producto)) return;

    try {
      // Construir query params
      const qs = new URLSearchParams({ cia, ramo, producto }).toString();
      const res = await fetch(`/api/comisiones/lookup?${qs}`);
      const data = await res.json();

      if (data.ok && data.pct !== null) {
        if (shouldKeepCompanyCommission(item)) {
          const tr = tbody.children[index];
          if (tr) {
            const pctInput = tr.querySelector('.pct-comp');
            if (pctInput) pctInput.value = item.comision_compania_pct || '';

            const impInput = tr.querySelector('.imp-comp');
            if (impInput) impInput.value = item.comision_compania_importe || '';

            const impSubInput = tr.querySelector('.imp-sub');
            if (impSubInput) impSubInput.value = item.comision_subagente_importe || '';
          }
          if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
          return;
        }

        const pctVal = parseFloat(data.pct);
        if (!Number.isFinite(pctVal)) return;

        // Actualizar modelo
        item.comision_compania_pct = pctVal;
        setCompanyCommissionSource(item, 'tabla');
        
        // Recalcular importe cía
        const neta = item.prima_neta || '';
        item.comision_compania_importe = computeCommissionAmount(neta, pctVal);

        // Recalcular importe subagente (si hay %)
        const subPct = item.comision_subagente_pct || '';
        if (subPct) {
          item.comision_subagente_importe = computeSubAgentCommissionAmount(item.comision_compania_importe, subPct);
        }

        // Actualizar DOM
        const tr = tbody.children[index];
        if (tr) {
          const pctInput = tr.querySelector('.pct-comp');
          if (pctInput) pctInput.value = pctVal;

          const impInput = tr.querySelector('.imp-comp');
          if (impInput) impInput.value = item.comision_compania_importe || '';

          const impSubInput = tr.querySelector('.imp-sub');
          if (impSubInput) impSubInput.value = item.comision_subagente_importe || '';
        }

        // Actualizar total global
        if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
      }
    } catch (err) {
      console.error('Error fetching commission pct:', err);
    }
  }

  // Cambios en select de Ramo por fila
  tbody.addEventListener('change', (e) => {
    const sel = e.target.closest('.ramo-select');
    if (!sel) return;
    const td = sel.closest('td');
    const idx = Number(td?.dataset?.index);
    if (!Number.isFinite(idx)) return;
    extractedItems[idx].ramo = sel.value || '';
    // Al cambiar ramo, poblar select de productos relacionados (si los hay)
    populateProductsForRamo(idx, sel.value || '').then(()=>{}).catch(()=>{});
    // NUEVO: buscar comisión
    fetchCommissionPct(idx);
    scheduleAutoSave();
  });

  // Delegación: cambio de producto seleccionado
  tbody.addEventListener('change', (e) => {
    const prodSel = e.target.closest('.producto-select');
    if (!prodSel) return;
    const idx = Number(prodSel.dataset.index);
    if (!Number.isFinite(idx)) return;
    const val = prodSel.value || '';
    // Si el option value es un id numeric y se quiere mostrar nombre, preferimos mostrar texto
    const text = prodSel.options[prodSel.selectedIndex]?.text || val;
    extractedItems[idx].ramos_producto = text;
    if (!extractedItems[idx].cia_value) {
      const g = __inferIssuerForItem(extractedItems[idx]);
      if (g) {
        extractedItems[idx].cia_value = g;
        const optG = getIssuerOptions().find(o => o.value === g);
        extractedItems[idx].cia = optG ? optG.text : (extractedItems[idx].cia || '');
        const tr = tbody.children[idx];
        if (tr) {
          const ciaSel = tr.querySelector('.issuer-row');
          if (ciaSel) ciaSel.value = g;
        }
      }
    }
    fetchCommissionPct(idx);
    scheduleAutoSave();
  });

  // Helper para celdas
  function getTd(index, field) {
    return tbody.querySelector(`td[data-index="${index}"][data-field="${field}"]`);
  }

  function __normIssuerValue(v) {
    return (v || '').toString().trim().toLowerCase();
  }

  function __rowIssuerValue(index) {
    const item = extractedItems[index] || {};
    let v = (item.cia_value || '').trim() || findIssuerValueByText(item.cia || '');
    if (!v) {
      const tr = tbody.children[index];
      const sel = tr ? tr.querySelector('.issuer-row') : null;
      v = sel ? (sel.value || '') : '';
    }
    return __normIssuerValue(v);
  }

  function __isGrandiaEpsRow(index) {
    const v = __rowIssuerValue(index);
    return v === 'grandia-eps' || v.includes('grandia');
  }

  // Actualiza dependientes sin modificar la celda activa
  function updateDependents(index, sourceField, activeTd) {
    const item = extractedItems[index] || {};
    const comercial = (item.prima_comercial || '').toString().trim();
    const neta = (item.prima_neta || '').toString().trim();

    if (sourceField === 'prima_comercial') {
      if (comercial) {
        const netaCalc = computePrimaNetaFromComercial(comercial);
        const igvCalc = computePrimaIGVFromComercial(comercial);
        item.prima_neta = netaCalc;
        item.prima_comercial_igv = igvCalc;
        const netaTd = getTd(index, 'prima_neta');
        const igvTd = getTd(index, 'prima_comercial_igv');
        if (netaTd && netaTd !== activeTd) netaTd.textContent = netaCalc;
        if (igvTd && igvTd !== activeTd) igvTd.textContent = igvCalc;
      } else {
        item.prima_neta = '';
        item.prima_comercial_igv = '';
        const netaTd = getTd(index, 'prima_neta');
        const igvTd = getTd(index, 'prima_comercial_igv');
        if (netaTd && netaTd !== activeTd) netaTd.textContent = '';
        if (igvTd && igvTd !== activeTd) igvTd.textContent = '';
      }
    } else if (sourceField === 'prima_neta') {
      if (neta) {
        const comercialCalc = computePrimaComercialFromNeta(neta);
        const igvCalc = computePrimaIGVFromComercial(comercialCalc);
        item.prima_comercial = comercialCalc;
        item.prima_comercial_igv = igvCalc;
        const comercialTd = getTd(index, 'prima_comercial');
        const igvTd = getTd(index, 'prima_comercial_igv');
        if (comercialTd && comercialTd !== activeTd) comercialTd.textContent = comercialCalc;
        if (igvTd && igvTd !== activeTd) igvTd.textContent = igvCalc;
      } else {
        item.prima_comercial = '';
        item.prima_comercial_igv = '';
        const comercialTd = getTd(index, 'prima_comercial');
        const igvTd = getTd(index, 'prima_comercial_igv');
        if (comercialTd && comercialTd !== activeTd) comercialTd.textContent = '';
        if (igvTd && igvTd !== activeTd) igvTd.textContent = '';
      }
    }

    // Recalcular comisión de compañía y subagente
    const pct = item.comision_compania_pct || (pctComCompaniaEl?.value || '');
    const prevImp = item.comision_compania_importe || '';
    item.comision_compania_importe = pct ? computeCommissionAmount(item.prima_neta || '', pct) : prevImp;
    const impTdInput = tbody.querySelector(`td[data-index="${index}"][data-field="comision_compania_importe"] .imp-comp`);
    if (impTdInput) impTdInput.value = item.comision_compania_importe || '';

    const subPct = item.comision_subagente_pct || (pctComSubAgenteEl?.value || '');
    const prevSubImp = item.comision_subagente_importe || '';
    item.comision_subagente_importe = (subPct && item.comision_compania_importe) ? computeSubAgentCommissionAmount(item.comision_compania_importe || '', subPct) : prevSubImp;
    const impSubTdInput = tbody.querySelector(`td[data-index="${index}"][data-field="comision_subagente_importe"] .imp-sub`);
    if (impSubTdInput) impSubTdInput.value = item.comision_subagente_importe || '';

    // Actualiza total superior
    if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
  }

  // Edición de celdas contenteditable
  function isDateField(field) {
    return field === 'inicio_vigencia' ||
           field === 'vencimiento' ||
           field === 'fecha_emision' ||
           field === 'fecha_vencimiento' ||
           field === 'fecha_pago';
  }
  function isRimacSelected() {
    const val = (issuerEl?.value || '').toLowerCase();
    const txt = issuerEl?.options?.[issuerEl.selectedIndex]?.text?.toLowerCase?.() || '';
    return val.includes('rimac') || txt.includes('rimac');
  }
  function maskDate(value) {
    const digits = (value || '').toString().replace(/[^\d]/g, '').slice(0, 8);
    const a = digits.slice(0, 2);
    const b = digits.slice(2, 4);
    const c = digits.slice(4, 8);
    if (digits.length <= 2) return a;
    if (digits.length <= 4) return `${a}/${b}`;
    return `${a}/${b}/${c}`;
  }
  function isPositivaSelected() {
    const val = (issuerEl?.value || '').toLowerCase();
    const txt = issuerEl?.options?.[issuerEl.selectedIndex]?.text?.toLowerCase?.() || '';
    return val.includes('positiva') || txt.includes('positiva') || val.includes('lpv');
  }
  function sanitizeDateInCell(td) {
    // No reconstruir la fecha mientras el usuario edita: preserva el cursor.
    return (td.textContent || '').trim();
  }
  function getDigitsFromCell(td) {
    return (td.textContent || '').replace(/[^\d]/g, '');
  }
  function setCaretToEnd(el) {
    try {
      const sel = window.getSelection();
      const range = document.createRange();
      range.selectNodeContents(el);
      range.collapse(false);
      sel.removeAllRanges();
      sel.addRange(range);
    } catch (e) {}
  }
  function setDateByDigits(td, digits) {
    const limited = digits.slice(0, 8);
    const a = limited.slice(0, 2);
    const b = limited.slice(2, 4);
    const c = limited.slice(4, 8);
    const masked = limited.length <= 2 ? a : (limited.length <= 4 ? `${a}/${b}` : `${a}/${b}/${c}`);
    td.textContent = masked;
    setCaretToEnd(td);
    return masked;
  }

  // Campos numéricos contenteditable
  function isNumericField(field) {
    return field === 'prima_neta' ||
           field === 'prima_comercial' ||
           field === 'prima_comercial_igv';
  }
  function sanitizeNumericText(text) {
    let s = (text || '').toString();
    s = s.replace(/[−–—]/g, '-');
    let forceNeg = false;
    const parenMatch = s.trim().match(/^\((.*)\)$/);
    if (parenMatch) {
      forceNeg = true;
      s = (parenMatch[1] || '').toString();
    }
    let out = '';
    let hasSign = false;
    let lastWasSep = false;
    if (forceNeg) {
      out = '-';
      hasSign = true;
    }
    for (let i = 0; i < s.length; i++) {
      const ch = s[i];
      if (ch >= '0' && ch <= '9') { out += ch; lastWasSep = false; continue; }
      if (ch === '-' && !hasSign && out.length === 0) { out += ch; hasSign = true; lastWasSep = false; continue; }
      if (ch === '.' || ch === ',') {
        if (out.length === 0 || out === '-') continue;
        if (lastWasSep) continue;
        out += ch;
        lastWasSep = true;
        continue;
      }
      // ignorar todo lo demás
    }
    return out;
  }
  function insertTextAtCursor(text) {
    try {
      document.execCommand('insertText', false, text);
    } catch (e) {
      const sel = window.getSelection();
      if (!sel || sel.rangeCount === 0) return;
      const range = sel.getRangeAt(0);
      range.deleteContents();
      range.insertNode(document.createTextNode(text));
    }
  }

  // Fechas: edición natural en la posición del cursor, sin reordenar dígitos.
  tbody.addEventListener('keydown', (e) => {
    const td = e.target.closest('td.editable');
    if (!td || !isDateField(td.dataset.field)) return;
    if (e.key === 'Enter') { e.preventDefault(); td.blur(); return; }
    if (e.ctrlKey || e.metaKey || e.altKey || e.key.length !== 1) return;
    if (!/^[0-9/]$/.test(e.key)) e.preventDefault();
  });

  // Pegar una fecha completa reemplaza el contenido de la celda.
  tbody.addEventListener('paste', (e) => {
    const td = e.target.closest('td.editable');
    if (!td || !isDateField(td.dataset.field)) return;
    const text = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    e.preventDefault();
    const value = text.trim();
    const sel = window.getSelection();
    const wholeCellSelected = sel && sel.rangeCount &&
      sel.toString().length === (td.textContent || '').length;
    if (wholeCellSelected || /^\d{1,2}[/\-]\d{1,2}[/\-]\d{4}$/.test(value)) {
      td.textContent = value.replace(/-/g, '/');
      setCaretToEnd(td);
      td.dispatchEvent(new Event('input', { bubbles: true }));
    } else {
      insertTextAtCursor(value.replace(/[^\d/]/g, ''));
    }
  });

  // Filtro de teclado: numéricos solo dígitos, separador decimal y signo inicial
  tbody.addEventListener('keydown', (e) => {
    const td = e.target.closest('td.editable');
    if (!td) return;
    const field = td.dataset.field;
    if (!isNumericField(field)) return;
    const nav = ['ArrowLeft','ArrowRight','ArrowUp','ArrowDown','Tab','Home','End'];
    if (nav.includes(e.key) || e.ctrlKey || e.metaKey) return;
    if (e.key === 'Enter') { e.preventDefault(); td.blur(); return; }
    if (e.key === 'Backspace' || e.key === 'Delete') return;
    if (/\d/.test(e.key)) return;
    if (e.key === '.' || e.key === ',') {
      return;
    }
    if (e.key === '-') {
      const cur = td.textContent || '';
      if (cur.length === 0 && !cur.startsWith('-')) return;
    }
    e.preventDefault();
  });

  // Filtro de pegado: numéricos
  tbody.addEventListener('paste', (e) => {
    const td = e.target.closest('td.editable');
    if (!td) return;
    const field = td.dataset.field;
    if (!isNumericField(field)) return;
    const text = (e.clipboardData || window.clipboardData)?.getData('text') || '';
    e.preventDefault();
    const cleaned = sanitizeNumericText(text);
    insertTextAtCursor(cleaned);
  });

  // Filtro de pegado: texto plano para el resto de campos (evita estilos blancos pegados desde el header)
  tbody.addEventListener('paste', (e) => {
    const td = e.target.closest('td.editable');
    if (!td) return;
    const field = td.dataset.field;
    if (isDateField(field) || isNumericField(field)) return;
    const text = (e.clipboardData || window.clipboardData)?.getData('text/plain') || '';
    e.preventDefault();
    insertTextAtCursor(text);
    // Asegurar que no queden spans/formatos
    setTimeout(() => { td.textContent = (td.textContent || '').trim(); }, 0);
  });

  tbody.addEventListener('input', (e) => {
    const td = e.target.closest('td.editable');
    if (!td) return;
    const idx = Number(td.dataset.index);
    const field = td.dataset.field;
    if (!Number.isFinite(idx) || !field) return;

    if (isDateField(field)) {
      extractedItems[idx][field] = (td.textContent || '').trim();
    } else if (isNumericField(field)) {
      const cur = td.textContent || '';
      const cleaned = normalizeSignedEditableText(cur);
      if (cur !== cleaned) td.textContent = cleaned;
      extractedItems[idx][field] = cleaned;
    } else {
      extractedItems[idx][field] = (td.textContent || '').trim();
    }
    if (field === 'prima_comercial' || field === 'prima_neta') {
      updateDependents(idx, field, td);
    }
    if (field === 'inicio_vigencia' || field === 'vencimiento') {
      syncTipoVigenciaTopFromDates(extractedItems);
    }
    if (field === 'inicio_vigencia') {
      if (!finVigenciaManualOverrides.has(idx)) {
        const inicio = (extractedItems[idx].inicio_vigencia || '').toString().trim();
        const calc = computeFinVigenciaTrimestral(inicio);
        if (calc) {
          extractedItems[idx].vencimiento = calc;
          const venTd = getTd(idx, 'vencimiento');
          if (venTd && venTd !== td) venTd.textContent = calc;
        }
      }
    }
    if (field === 'vencimiento') {
      const inicio = (extractedItems[idx].inicio_vigencia || '').toString().trim();
      const finActual = (extractedItems[idx].vencimiento || '').toString().trim();
      const calc = inicio ? computeFinVigenciaTrimestral(inicio) : '';
      if (calc && finActual && finActual !== calc) {
        finVigenciaManualOverrides.add(idx);
      } else if (!finActual || finActual === calc) {
        finVigenciaManualOverrides.delete(idx);
      }
    }
  });

  // Formateo en blur y guardado
  tbody.addEventListener('focusout', (e) => {
    const td = e.target.closest('td.editable');
    if (!td) return;
    const idx = Number(td.dataset.index);
    const field = td.dataset.field;
    if (!Number.isFinite(idx) || !field) return;

    if (isDateField(field)) {
      const fecha = (td.textContent || '').trim();
      const valida = !fecha || !!parseDMYDateStrict(fecha);
      td.style.outline = valida ? '' : '2px solid #dc3545';
      td.title = valida ? '' : 'Fecha inválida: usa DD/MM/AAAA';
      extractedItems[idx][field] = fecha;
    }

    if (field === 'prima_comercial' || field === 'prima_neta' || field === 'prima_comercial_igv') {
      const formatted = formatSignedAmount(td.textContent);
      td.textContent = formatted;
      extractedItems[idx][field] = formatted;
    } else {
      extractedItems[idx][field] = td.textContent.trim();
    }

    if (field === 'fecha_emision') {
      if (__isGrandiaEpsRow(idx)) {
        const emision = (extractedItems[idx].fecha_emision || '').toString().trim();
        const calc = addDaysToDateStr(emision, 15);
        extractedItems[idx].fecha_vencimiento = calc || '';
        extractedItems[idx].ultimo_dia_pago = calc || '';
        const fvTd = getTd(idx, 'fecha_vencimiento');
        if (fvTd) fvTd.textContent = calc || '';
      }
    }
    if (field === 'numero_poliza') {
      hydratePolicyDataForRow(idx).catch(err => {
        console.error('Error hydrating policy data for row:', err);
      });
    }

    // NUEVO: Auto-relleno de 'ramos_producto'
    // Si se edita Producto en una fila, y las demás filas tienen ese campo vacío, replicarlo.
    if (field === 'ramos_producto') {
      const val = extractedItems[idx][field];
      // Buscar comisión para la fila actual
      fetchCommissionPct(idx);

      if (val) {
        let changed = false;
        extractedItems.forEach((it, i) => {
          if (i !== idx && (!it.ramos_producto || it.ramos_producto.trim() === '')) {
            it.ramos_producto = val;
            // Actualizar celda visualmente
            const cell = getTd(i, 'ramos_producto');
            if (cell) cell.textContent = val;
            changed = true;
            // Buscar comisión para las filas autocompletadas
            fetchCommissionPct(i);
          }
        });
        if (changed) scheduleAutoSave();
      }
    }

    if (field === 'inicio_vigencia') {
      if (!finVigenciaManualOverrides.has(idx)) {
        const inicio = (extractedItems[idx].inicio_vigencia || '').toString().trim();
        const calc = computeFinVigenciaTrimestral(inicio);
        if (calc) {
          extractedItems[idx].vencimiento = calc;
          const venTd = getTd(idx, 'vencimiento');
          if (venTd && venTd !== td) venTd.textContent = calc;
        }
      }
    }
    if (field === 'vencimiento') {
      const inicio = (extractedItems[idx].inicio_vigencia || '').toString().trim();
      const finActual = (extractedItems[idx].vencimiento || '').toString().trim();
      const calc = inicio ? computeFinVigenciaTrimestral(inicio) : '';
      if (calc && finActual && finActual !== calc) {
        finVigenciaManualOverrides.add(idx);
      } else if (!finActual || finActual === calc) {
        finVigenciaManualOverrides.delete(idx);
      }
    }
    if (field === 'prima_comercial' || field === 'prima_neta') {
      updateDependents(idx, field, td);
    }
    if (field === 'inicio_vigencia' || field === 'vencimiento') {
      syncTipoVigenciaTopFromDates(extractedItems);
    }
    scheduleAutoSave();
  });

  // Evitar salto de línea en Enter
  tbody.addEventListener('keydown', (e) => {
    const td = e.target.closest('td.editable');
    if (!td) return;
    if (e.key === 'Enter') {
      e.preventDefault();
      td.blur();
    }
  });

  // Cambio en % Comisión Cía por fila
  tbody.addEventListener('input', (e) => {
    const input = e.target.closest('input.pct-comp');
    if (!input) return;
    const td = input.closest('td');
    const idx = Number(td?.dataset?.index);
    if (!Number.isFinite(idx)) return;

    const pct = input.value || '';
    extractedItems[idx].comision_compania_pct = pct;
    const neta = extractedItems[idx].prima_neta || '';
    extractedItems[idx].comision_compania_importe = pct ? computeCommissionAmount(neta, pct) : '';
    setCompanyCommissionSource(extractedItems[idx], pct ? 'manual' : '');
    const impEl = input.closest('tr')?.querySelector('.imp-comp');
    if (impEl) impEl.value = extractedItems[idx].comision_compania_importe || '';

    const subPct = extractedItems[idx].comision_subagente_pct || '';
    const impSubEl = input.closest('tr')?.querySelector('.imp-sub');
    extractedItems[idx].comision_subagente_importe = subPct ? computeSubAgentCommissionAmount(extractedItems[idx].comision_compania_importe || '', subPct) : '';
    if (impSubEl) impSubEl.value = extractedItems[idx].comision_subagente_importe || '';

    if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
    scheduleAutoSave();
  });

  // Cambio en % Comisión Sub Agente por fila
  tbody.addEventListener('input', (e) => {
    const input = e.target.closest('input.pct-sub');
    if (!input) return;
    const td = input.closest('td');
    const idx = Number(td?.dataset?.index);
    if (!Number.isFinite(idx)) return;

    const subPct = input.value || '';
    extractedItems[idx].comision_subagente_pct = subPct;
    const compImport = extractedItems[idx].comision_compania_importe || '';
    extractedItems[idx].comision_subagente_importe = subPct ? computeSubAgentCommissionAmount(compImport, subPct) : '';
    const impSubEl = input.closest('tr')?.querySelector('.imp-sub');
    if (impSubEl) impSubEl.value = extractedItems[idx].comision_subagente_importe || '';

    scheduleAutoSave();
  });

  // Cambio manual en Importe Comisión Cía por fila
  tbody.addEventListener('input', (e) => {
    const input = e.target.closest('input.imp-comp');
    if (!input) return;
    const td = input.closest('td');
    const idx = Number(td?.dataset?.index);
    if (!Number.isFinite(idx)) return;

    const imp = formatSignedAmount(input.value);
    input.value = imp;
    extractedItems[idx].comision_compania_importe = imp;
    setCompanyCommissionSource(extractedItems[idx], imp ? 'manual' : '');

    const neta = extractedItems[idx].prima_neta || '';
    extractedItems[idx].comision_compania_pct = imp ? computeCompanyPctFromImport(neta, imp) : '';
    const pctEl = input.closest('tr')?.querySelector('.pct-comp');
    if (pctEl) pctEl.value = extractedItems[idx].comision_compania_pct || '';

    const subPct = extractedItems[idx].comision_subagente_pct || '';
    extractedItems[idx].comision_subagente_importe = subPct ? computeSubAgentCommissionAmount(imp, subPct) : '';
    const impSubEl = input.closest('tr')?.querySelector('.imp-sub');
    if (impSubEl) impSubEl.value = extractedItems[idx].comision_subagente_importe || '';

    if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
    scheduleAutoSave();
  });

  // Cambio manual en Importe Comisión Sub Agente por fila
  tbody.addEventListener('input', (e) => {
    const input = e.target.closest('input.imp-sub');
    if (!input) return;
    const td = input.closest('td');
    const idx = Number(td?.dataset?.index);
    if (!Number.isFinite(idx)) return;

    const impSub = formatSignedAmount(input.value);
    input.value = impSub;
    extractedItems[idx].comision_subagente_importe = impSub;

    const compImport = extractedItems[idx].comision_compania_importe || '';
    extractedItems[idx].comision_subagente_pct = impSub ? computeSubPctFromImport(compImport, impSub) : '';
    const pctSubEl = input.closest('tr')?.querySelector('.pct-sub');
    if (pctSubEl) pctSubEl.value = extractedItems[idx].comision_subagente_pct || '';

    scheduleAutoSave();
  });

  // Acciones por fila (Eliminar/Duplicar/Cuotas)
  tbody.addEventListener('click', async (e) => {
    const btnRemove = e.target.closest('.action-remove');
    const btnDup = e.target.closest('.action-duplicate');
    const btnAttach = e.target.closest('.action-attach-factura');
    const btnAddCuota = e.target.closest('.action-add-cuota');
    const btnRemoveCuota = e.target.closest('.action-remove-cuota');
    const btnRemoveAllCuotas = e.target.closest('.action-remove-all-cuotas');
    
    if (!btnRemove && !btnDup && !btnAttach && !btnAddCuota && !btnRemoveCuota && !btnRemoveAllCuotas) return;

    const btn = (btnRemove || btnDup || btnAttach || btnAddCuota || btnRemoveCuota || btnRemoveAllCuotas);
    const idx = Number(btn?.dataset?.index);
    if (!Number.isFinite(idx)) return;

    if (btnAddCuota) {
      if (!extractedItems[idx].cuotas) extractedItems[idx].cuotas = [];
      const c = buildAutoNextCuota(idx);
      ensureCuotaKey(c);
      extractedItems[idx].cuotas.push(c);
      sortCuotasInPlaceForRow(idx);
      refreshCuotasUI(idx);
      scheduleAutoSave();
      return;
    }

    if (btnRemoveCuota) {
      if (window.Swal) {
        const res = await Swal.fire({
          title: '¿Eliminar cuota?',
          text: 'Se eliminará la información del cupón.',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Sí, eliminar',
          cancelButtonText: 'Cancelar'
        });
        if (!res.isConfirmed) return;
      } else {
        if (!confirm('¿Estás seguro de eliminar esta cuota?')) return;
      }

      const cuotaIdx = Number(btn.dataset.cuotaIndex);
      if (Number.isFinite(cuotaIdx) && extractedItems[idx].cuotas) {
        const cuota = extractedItems[idx].cuotas[cuotaIdx];
        const cuotaKey = cuota ? getCuotaFileMapKey(idx, cuota) : '';
        const prevFile = cuotaKey ? cuotaFacturaFileMap.get(cuotaKey) : null;
        if (prevFile) {
          cuotaFacturaFileMap.delete(cuotaKey);
          try {
            const arr = rowFacturasMap.get(idx) || [];
            const newArr = arr.filter(x => keyForFile(x) !== keyForFile(prevFile));
            rowFacturasMap.set(idx, newArr);
          } catch (_) {}
        }
        extractedItems[idx].cuotas.splice(cuotaIdx, 1);
        sortCuotasInPlaceForRow(idx);
        refreshCuotasUI(idx);
        updateRowFilesUI(idx);
        scheduleAutoSave();
      }
      return;
    }

    if (btnRemoveAllCuotas) {
      const cuotas = Array.isArray(extractedItems[idx]?.cuotas) ? extractedItems[idx].cuotas : [];
      if (!cuotas.length) return;

      if (window.Swal) {
        const res = await Swal.fire({
          title: '¿Eliminar todos los cupones?',
          text: 'Se eliminarán todas las cuotas y sus archivos adjuntos de esta fila.',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Sí, eliminar todo',
          cancelButtonText: 'Cancelar'
        });
        if (!res.isConfirmed) return;
      } else {
        if (!confirm('¿Estás seguro de eliminar todos los cupones de esta fila?')) return;
      }

      cuotas.forEach(cuota => {
        const cuotaKey = getCuotaFileMapKey(idx, cuota);
        const prevFile = cuotaKey ? cuotaFacturaFileMap.get(cuotaKey) : null;
        if (!prevFile) return;

        cuotaFacturaFileMap.delete(cuotaKey);
        try {
          const arr = rowFacturasMap.get(idx) || [];
          const newArr = arr.filter(x => keyForFile(x) !== keyForFile(prevFile));
          rowFacturasMap.set(idx, newArr);
        } catch (_) {}
      });

      extractedItems[idx].cuotas = [];
      refreshCuotasUI(idx);
      updateRowFilesUI(idx);
      scheduleAutoSave();
      return;
    }

    if (btnAttach) {
      const tr = tbody.querySelectorAll('tr')[idx];
      const input = tr?.querySelector('.input-facturas');
      input?.click();
      return;
    }

    if (btnRemove) {
      if (window.Swal) {
        const res = await Swal.fire({
          title: '¿Eliminar fila?',
          text: 'Esta acción no se puede deshacer.',
          icon: 'warning',
          showCancelButton: true,
          confirmButtonText: 'Sí, eliminar',
          cancelButtonText: 'Cancelar'
        });
        if (!res.isConfirmed) return;
      } else {
        if (!confirm('¿Estás seguro de eliminar esta fila?')) return;
      }

      extractedItems.splice(idx, 1);
      const newMap = new Map();
      Array.from(rowFacturasMap.entries()).forEach(([k, v]) => {
        if (k < idx) newMap.set(k, v);
        else if (k > idx) newMap.set(k - 1, v);
      });
      rowFacturasMap = newMap;
      const newCuotaMap = new Map();
      Array.from(cuotaFacturaFileMap.entries()).forEach(([k, f]) => {
        const parts = __splitCuotaFileMapKey(k);
        const ri = parts.rowIdx;
        const ck = parts.cuotaKey;
        if (!Number.isFinite(ri) || !ck) return;
        if (ri < idx) newCuotaMap.set(k, f);
        else if (ri > idx) newCuotaMap.set(`${ri - 1}:${ck}`, f);
      });
      cuotaFacturaFileMap = newCuotaMap;
      render(extractedItems);
      if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
      const newIndex = Math.max(0, Math.min(idx, extractedItems.length - 1));
      setTimeout(() => {
        const firstCell = tbody.querySelector(`td[data-index="${newIndex}"][data-field="recibo"]`);
        firstCell?.focus();
      }, 0);
      scheduleAutoSave();
      return;
    }

    if (btnDup) {
      const src = (extractedItems[idx] || {});
      const srcCuotas = Array.isArray(src.cuotas) ? src.cuotas : [];
      ensureCuotasKeys(srcCuotas);
      const cuotaFiles = new Map();
      srcCuotas.forEach(c => {
        const mk = getCuotaFileMapKey(idx, c);
        const f = cuotaFacturaFileMap.get(mk);
        if (f) cuotaFiles.set(ensureCuotaKey(c), f);
      });
      const copy = {
        ...src,
        cuotas: srcCuotas.map(c => {
          const cc = { ...(c || {}) };
          try {
            Object.defineProperty(cc, '__key', { value: __genCuotaKey(), enumerable: false, configurable: true, writable: true });
          } catch (_) {
            cc.__key = __genCuotaKey();
          }
          return cc;
        })
      };
      extractedItems.splice(idx + 1, 0, copy);
      const files = rowFacturasMap.get(idx);
      if (files && files.length) {
        const shifted = new Map();
        Array.from(rowFacturasMap.entries()).forEach(([k, v]) => {
          if (k <= idx) shifted.set(k, v);
          else shifted.set(k + 1, v);
        });
        rowFacturasMap = shifted;
        rowFacturasMap.set(idx + 1, files.slice());
      }
      const shiftedCuota = new Map();
      Array.from(cuotaFacturaFileMap.entries()).forEach(([k, f]) => {
        const parts = __splitCuotaFileMapKey(k);
        const ri = parts.rowIdx;
        const ck = parts.cuotaKey;
        if (!Number.isFinite(ri) || !ck) return;
        if (ri <= idx) shiftedCuota.set(k, f);
        else shiftedCuota.set(`${ri + 1}:${ck}`, f);
      });
      (copy.cuotas || []).forEach((cNew, ci) => {
        const cOld = srcCuotas[ci];
        const f = cOld ? cuotaFiles.get(ensureCuotaKey(cOld)) : null;
        if (f) shiftedCuota.set(getCuotaFileMapKey(idx + 1, cNew), f);
      });
      cuotaFacturaFileMap = shiftedCuota;
      render(extractedItems);
      if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
      setTimeout(() => {
        const firstCell = tbody.querySelector(`td[data-index="${idx + 1}"][data-field="recibo"]`);
        firstCell?.focus();
      }, 0);
      scheduleAutoSave();
      return;
    }
  });

  tbody.addEventListener('input', (e) => {
    const cc = e.target.closest('.cuota-cupon');
    const cv = e.target.closest('.cuota-vencimiento');
    const ci = e.target.closest('.cuota-importe');
    const cf = e.target.closest('.cuota-factura');
    const cp = e.target.closest('.cuota-fecha');
    
    if (!cc && !cv && !ci && !cf && !cp) return;
    
    const src = (cc || cv || ci || cf || cp);
    const idx = Number(src.dataset.index);
    const cuotaIdx = Number(src.dataset.cuotaIndex);
    if (!Number.isFinite(idx) || !Number.isFinite(cuotaIdx)) return;
    if (!extractedItems[idx] || !extractedItems[idx].cuotas[cuotaIdx]) return;
    
    if (cc) {
      extractedItems[idx].cuotas[cuotaIdx].cupon = cc.value;
    }
    if (cv) {
      const masked = maskDate(cv.value || '');
      if (cv.value !== masked) cv.value = masked;
      extractedItems[idx].cuotas[cuotaIdx].fecha_vencimiento = masked;
      if ((masked || '').replace(/[^\d]/g, '').length === 8 && parseDMYDateStrict(masked)) {
        propagateCuotaDueDatesFrom(idx, cuotaIdx);
        refreshCuotasUI(idx);
      }
    }
    if (ci) {
      const cleaned = sanitizeNumericText(ci.value);
      if (ci.value !== cleaned) ci.value = cleaned;
      extractedItems[idx].cuotas[cuotaIdx].importe = cleaned;
    }
    if (cf) {
      extractedItems[idx].cuotas[cuotaIdx].factura = cf.value;
    }
    if (cp) {
      const masked = maskDate(cp.value || '');
      if (cp.value !== masked) cp.value = masked;
      extractedItems[idx].cuotas[cuotaIdx].fecha_pago = masked;
    }
    syncFirstCuotaToRow(idx);
    scheduleAutoSave();
  });

  function refreshCuotasUI(index) {
    sortCuotasInPlaceForRow(index);
    const tr = tbody.querySelectorAll('tr')[index];
    if (!tr) return;
    const actionsCol = tr.querySelector('.actions-col');
    if (actionsCol) {
      actionsCol.innerHTML = buildActions(index);
    }
    updateRowFilesUI(index);
  }

  function updateRowFilesUI(index) {
    const tr = tbody.querySelectorAll('tr')[index];
    if (!tr) return;
    const badge = tr.querySelector('.facturas-count');
    const listEl = tr.querySelector('.list-facturas');
    const arr = rowFacturasMap.get(index) || [];
    if (badge) badge.textContent = String(arr.length);
    if (listEl) {
      listEl.innerHTML = arr.length ? ('<ul class="list-unstyled mb-0">' + arr.map((f, i) => {
        const name = f.name || 'archivo.pdf';
        return `<li class="d-flex align-items-center justify-content-between mb-1">
          <span class="text-truncate" style="max-width:220px;" title="${name}">${name}</span>
          <span class="d-flex gap-2">
            <button type="button" class="btn btn-sm btn-outline-secondary p-0 px-2 act-view-file" data-index="${index}" data-file="${i}"><i class="bi bi-eye"></i></button>
            <button type="button" class="btn btn-sm btn-link text-danger p-0 border-0 act-remove-file" data-index="${index}" data-file="${i}"><i class="bi bi-x-circle"></i></button>
          </span>
        </li>`;
      }).join('') + '</ul>') : '<span class="text-muted small">Sin archivos de cuota.</span>';
    }
    const item = extractedItems[index] || {};
    const pf = tr.querySelector('.pane-factura');
    if (pf) pf.value = item.factura || '';
    const pfp = tr.querySelector('.pane-fecha');
    if (pfp) pfp.value = item.fecha_pago || '';
    // Campo de fecha vencimiento se gestiona desde la tabla (no en el panel de cuota)
  }

  tbody.addEventListener('change', (e) => {
    const cc = e.target.closest('.cuota-cupon');
    const cv = e.target.closest('.cuota-vencimiento');
    if (!cc && !cv) return;
    const src = (cc || cv);
    const idx = Number(src.dataset.index);
    if (!Number.isFinite(idx)) return;
    const changed = sortCuotasInPlaceForRow(idx);
    if (changed) {
      refreshCuotasUI(idx);
      updateRowFilesUI(idx);
      scheduleAutoSave();
    }
  });

  tbody.addEventListener('change', async (e) => {
    const input = e.target.closest('.input-facturas');
    if (!input) return;
    const idx = Number(input.dataset.index);
    if (!Number.isFinite(idx)) return;
    const files = Array.from(input.files || []);
    if (files.length) {
      const arr = rowFacturasMap.get(idx) || [];
      for (const f of files) {
        if (!arr.some(x => x.name === f.name && x.size === f.size)) {
          arr.push(f);
          if (/\.pdf$/i.test(f.name)) {
            const meta = await extractFacturaMetaFromFile(f);
            facturaMetaMap.set(keyForFile(f), meta);
            if (meta && Array.isArray(meta.cuotas) && meta.cuotas.length > 0) {
              mergeExtractedCuotas(idx, meta);
            } else if (meta && meta.factura) {
              if (extractedItems[idx]) {
                extractedItems[idx].factura = meta.factura || '';
                extractedItems[idx].fecha_pago = meta.fecha_pago || '';
                if (meta.fecha_vencimiento && !extractedItems[idx].fecha_vencimiento) {
                  extractedItems[idx].fecha_vencimiento = meta.fecha_vencimiento;
                }
                const tdFac = getTd(idx, 'factura');
                if (tdFac) tdFac.textContent = extractedItems[idx].factura || '';
                const tdFec = getTd(idx, 'fecha_pago');
                if (tdFec) tdFec.textContent = extractedItems[idx].fecha_pago || '';
                const tdV = getTd(idx, 'fecha_vencimiento');
                if (tdV && extractedItems[idx].fecha_vencimiento) tdV.textContent = extractedItems[idx].fecha_vencimiento;
                updateRowFilesUI(idx);
              }
            }
          }
        }
      }
      rowFacturasMap.set(idx, arr);
      updateRowFilesUI(idx);
      input.value = '';
    }
  });

  function syncFirstCuotaToRow(index) {
    if (!Number.isFinite(index) || !extractedItems[index]) return;
    const qs = extractedItems[index].cuotas || [];
    if (!qs.length) return;
    extractedItems[index].factura = qs[0]?.factura || '';
    extractedItems[index].fecha_pago = qs[0]?.fecha_pago || '';
    const tdFac = getTd(index, 'factura');
    if (tdFac) tdFac.textContent = extractedItems[index].factura || '';
    const tdFec = getTd(index, 'fecha_pago');
    if (tdFec) tdFec.textContent = extractedItems[index].fecha_pago || '';
  }

  async function attachCuotaFile(index, cuotaIdx, file) {
    if (!Number.isFinite(index) || !Number.isFinite(cuotaIdx) || !file) return;
    if (!extractedItems[index] || !extractedItems[index].cuotas || !extractedItems[index].cuotas[cuotaIdx]) return;

    const cuota = extractedItems[index].cuotas[cuotaIdx];
    const cuotaKey = getCuotaFileMapKey(index, cuota);
    const prev = cuotaFacturaFileMap.get(cuotaKey);
    if (prev) {
      try {
        const arrPrev = rowFacturasMap.get(index) || [];
        const cleaned = arrPrev.filter(x => keyForFile(x) !== keyForFile(prev));
        rowFacturasMap.set(index, cleaned);
      } catch (_) {}
    }

    cuotaFacturaFileMap.set(cuotaKey, file);

    const arr = rowFacturasMap.get(index) || [];
    if (!arr.some(x => keyForFile(x) === keyForFile(file))) {
      arr.push(file);
    }
    rowFacturasMap.set(index, arr);

    if (/\.pdf$/i.test(file.name)) {
      const meta = await extractFacturaMetaFromFile(file);
      facturaMetaMap.set(keyForFile(file), meta);
      if (cuota) {
        if (!cuota.factura && meta.factura) cuota.factura = meta.factura;
        if (!cuota.fecha_pago && meta.fecha_pago) cuota.fecha_pago = meta.fecha_pago;
        if (!cuota.fecha_vencimiento && meta.fecha_vencimiento) cuota.fecha_vencimiento = meta.fecha_vencimiento;
      }
      syncFirstCuotaToRow(index);
    }

    sortCuotasInPlaceForRow(index);
    refreshCuotasUI(index);
    updateRowFilesUI(index);
    scheduleAutoSave();
  }

  tbody.addEventListener('change', async (e) => {
    const input = e.target.closest('.cuota-file-input');
    if (!input) return;
    const idx = Number(input.dataset.index);
    const cuotaIdx = Number(input.dataset.cuotaIndex);
    if (!Number.isFinite(idx) || !Number.isFinite(cuotaIdx)) return;
    const file = (input.files && input.files[0]) ? input.files[0] : null;
    input.value = '';
    if (!file) return;
    await attachCuotaFile(idx, cuotaIdx, file);
  });

  tbody.addEventListener('click', (e) => {
    const btnView = e.target.closest('.cuota-file-view');
    const btnRem = e.target.closest('.cuota-file-remove');
    if (btnView || btnRem) {
      const idx = Number((btnView || btnRem).dataset.index);
      const cuotaIdx = Number((btnView || btnRem).dataset.cuotaIndex);
      if (!Number.isFinite(idx) || !Number.isFinite(cuotaIdx)) return;
      const cuota = extractedItems[idx]?.cuotas?.[cuotaIdx];
      if (!cuota) return;
      const k = getCuotaFileMapKey(idx, cuota);
      const file = cuotaFacturaFileMap.get(k);
      if (!file) return;
      if (btnView) {
        try {
          const url = URL.createObjectURL(file);
          const titleEl = document.getElementById('pdfModalLabel');
          if (titleEl) titleEl.textContent = `Factura: ${file.name}`;
          if (typeof window.openPdfInModal === 'function') {
            window.openPdfInModal(url);
          } else {
            window.open(url, '_blank', 'noopener');
          }
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
        } catch (_) {}
        return;
      }
      if (btnRem) {
        cuotaFacturaFileMap.delete(k);
        try {
          const arr = rowFacturasMap.get(idx) || [];
          const newArr = arr.filter(x => keyForFile(x) !== keyForFile(file));
          rowFacturasMap.set(idx, newArr);
        } catch (_) {}
        try {
          extractedItems[idx].cuotas[cuotaIdx].factura = '';
          extractedItems[idx].cuotas[cuotaIdx].fecha_pago = '';
        } catch (_) {}
        syncFirstCuotaToRow(idx);
        refreshCuotasUI(idx);
        updateRowFilesUI(idx);
        scheduleAutoSave();
        return;
      }
    }

    const dz = e.target.closest('.cuota-file-drop');
    if (!dz) return;
    const idx = Number(dz.dataset.index);
    const cuotaIdx = Number(dz.dataset.cuotaIndex);
    if (!Number.isFinite(idx) || !Number.isFinite(cuotaIdx)) return;
    const tr = tbody.querySelectorAll('tr')[idx];
    const input = tr?.querySelector(`.cuota-file-input[data-index="${idx}"][data-cuota-index="${cuotaIdx}"]`);
    input?.click();
  });

  tbody.addEventListener('dragover', (e) => {
    const dz = e.target.closest('.cuota-file-drop');
    if (!dz) return;
    e.preventDefault();
    dz.classList.add('dragover');
  });
  tbody.addEventListener('dragleave', (e) => {
    const dz = e.target.closest('.cuota-file-drop');
    if (!dz) return;
    dz.classList.remove('dragover');
  });
  tbody.addEventListener('drop', async (e) => {
    const dz = e.target.closest('.cuota-file-drop');
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove('dragover');
    const idx = Number(dz.dataset.index);
    const cuotaIdx = Number(dz.dataset.cuotaIndex);
    if (!Number.isFinite(idx) || !Number.isFinite(cuotaIdx)) return;
    const file = Array.from(e.dataTransfer?.files || []).find(f => /\.pdf$/i.test(f.name) || /^image\//i.test(f.type));
    if (!file) return;
    await attachCuotaFile(idx, cuotaIdx, file);
  });

  tbody.addEventListener('dragover', (e) => {
    const dz = e.target.closest('.drop-facturas');
    if (!dz) return;
    e.preventDefault();
    dz.classList.add('dragover');
  });
  tbody.addEventListener('dragleave', (e) => {
    const dz = e.target.closest('.drop-facturas');
    if (!dz) return;
    dz.classList.remove('dragover');
  });
  tbody.addEventListener('drop', async (e) => {
    const dz = e.target.closest('.drop-facturas');
    if (!dz) return;
    e.preventDefault();
    dz.classList.remove('dragover');
    const idx = Number(dz.dataset.index);
    if (!Number.isFinite(idx)) return;
    const files = Array.from(e.dataTransfer?.files || []).filter(f => /\.pdf$/i.test(f.name) || /^image\//i.test(f.type));
    if (!files.length) return;
    const arr = rowFacturasMap.get(idx) || [];
    for (const f of files) {
      if (!arr.some(x => x.name === f.name && x.size === f.size)) {
        arr.push(f);
        if (/\.pdf$/i.test(f.name)) {
          const meta = await extractFacturaMetaFromFile(f);
          facturaMetaMap.set(keyForFile(f), meta);
          if (meta && Array.isArray(meta.cuotas) && meta.cuotas.length > 0) {
            mergeExtractedCuotas(idx, meta);
          } else if (meta && meta.factura) {
            if (extractedItems[idx]) {
              extractedItems[idx].factura = meta.factura || '';
              extractedItems[idx].fecha_pago = meta.fecha_pago || '';
              if (meta.fecha_vencimiento && !extractedItems[idx].fecha_vencimiento) {
                extractedItems[idx].fecha_vencimiento = meta.fecha_vencimiento;
              }
              const tdFac = getTd(idx, 'factura');
              if (tdFac) tdFac.textContent = extractedItems[idx].factura || '';
              const tdFec = getTd(idx, 'fecha_pago');
              if (tdFec) tdFec.textContent = extractedItems[idx].fecha_pago || '';
              const tdV = getTd(idx, 'fecha_vencimiento');
              if (tdV && extractedItems[idx].fecha_vencimiento) tdV.textContent = extractedItems[idx].fecha_vencimiento;
              updateRowFilesUI(idx);
            }
          }
        }
      }
    }
    rowFacturasMap.set(idx, arr);
    updateRowFilesUI(idx);
  });

  // Click en la zona de drop abre el selector de archivos
  tbody.addEventListener('click', (e) => {
    const dz = e.target.closest('.drop-facturas');
    if (!dz) return;
    const idx = Number(dz.dataset.index);
    if (!Number.isFinite(idx)) return;
    const tr = tbody.querySelectorAll('tr')[idx];
    const input = tr?.querySelector('.input-facturas');
    input?.click();
  });

  tbody.addEventListener('click', (e) => {
    const btnView = e.target.closest('.act-view-file');
    const btnRem = e.target.closest('.act-remove-file');
    if (!btnView && !btnRem) return;
    const idx = Number((btnView || btnRem).dataset.index);
    const i = Number((btnView || btnRem).dataset.file);
    const arr = rowFacturasMap.get(idx) || [];
    const file = arr[i];
    if (!file) return;
    if (btnView) {
      try {
        const url = URL.createObjectURL(file);
        const titleEl = document.getElementById('pdfModalLabel');
        if (titleEl) titleEl.textContent = `Factura: ${file.name}`;
        if (typeof window.openPdfInModal === 'function') {
          window.openPdfInModal(url);
        } else {
          window.open(url, '_blank', 'noopener');
        }
        setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
      } catch (_) {}
      return;
    }
    if (btnRem) {
      try {
        const kf = keyForFile(file);
        let hitKey = '';
        Array.from(cuotaFacturaFileMap.entries()).some(([k, f]) => {
          if (f && keyForFile(f) === kf) {
            hitKey = k;
            return true;
          }
          return false;
        });
        if (hitKey) {
          cuotaFacturaFileMap.delete(hitKey);
          const parts = __splitCuotaFileMapKey(hitKey);
          const rowIdx = parts.rowIdx;
          const cuotaKey = parts.cuotaKey;
          if (Number.isFinite(rowIdx) && cuotaKey && extractedItems[rowIdx]?.cuotas) {
            const ci = extractedItems[rowIdx].cuotas.findIndex(c => (c && (c.__key || '') === cuotaKey));
            if (ci >= 0) {
              extractedItems[rowIdx].cuotas[ci].factura = '';
              extractedItems[rowIdx].cuotas[ci].fecha_pago = '';
              syncFirstCuotaToRow(rowIdx);
              refreshCuotasUI(rowIdx);
              updateRowFilesUI(rowIdx);
            }
          }
        }
      } catch (_) {}
      arr.splice(i, 1);
      rowFacturasMap.set(idx, arr);
      syncFirstCuotaToRow(idx);
      // Si ya no quedan archivos de cuota, resetear Factura y Fecha de Pago
      if (arr.length === 0) {
        if (extractedItems[idx]) {
          extractedItems[idx].factura = '';
          extractedItems[idx].fecha_pago = '';
        }
        const tr = tbody.querySelectorAll('tr')[idx];
        if (tr) {
          const pf = tr.querySelector('.pane-factura');
          if (pf) pf.value = '';
          const pfp = tr.querySelector('.pane-fecha');
          if (pfp) pfp.value = '';
        }
        const tdFac = getTd(idx, 'factura');
        if (tdFac) tdFac.textContent = '';
        const tdFec = getTd(idx, 'fecha_pago');
        if (tdFec) tdFec.textContent = '';
      }
      updateRowFilesUI(idx);
      scheduleAutoSave();
      return;
    }
  });

  tbody.addEventListener('input', (e) => {
    const pf = e.target.closest('.pane-factura');
    const pfp = e.target.closest('.pane-fecha');
    const xFlete = e.target.closest('.extra-flete');
    const xFob = e.target.closest('.extra-fob');
    const xSobr = e.target.closest('.extra-sobreseguro');
    const xNroF = e.target.closest('.extra-nro-factura');
    const xDesc = e.target.closest('.extra-descripcion');
    const xOrig = e.target.closest('.extra-origen');
    const xDest = e.target.closest('.extra-destino');
    const xEtd  = e.target.closest('.extra-etd');
    const xEta  = e.target.closest('.extra-eta');
    const xIp = e.target.closest('.extra-ip');
    const xProv = e.target.closest('.extra-proveedor');
    const xRuta = e.target.closest('.extra-ruta');
    const xPuer = e.target.closest('.extra-puerto');
    const xEmba = e.target.closest('.extra-embalaje');
    const xCert = e.target.closest('.extra-certificado');
    if (!pf && !pfp && !xFlete && !xFob && !xSobr && !xNroF && !xDesc && !xOrig && !xDest && !xEtd && !xEta && !xIp && !xProv && !xRuta && !xPuer && !xEmba && !xCert) return;
    const anySrc = (pf || pfp || xFlete || xFob || xSobr || xNroF || xDesc || xOrig || xDest || xEtd || xEta || xIp || xProv || xRuta || xPuer || xEmba || xCert);
    const idx = Number(anySrc.dataset.index);
    if (!Number.isFinite(idx)) return;
    if (!extractedItems[idx]) return;
    if (pf) {
      extractedItems[idx].factura = pf.value;
      const td = getTd(idx, 'factura');
      if (td) td.textContent = pf.value || '';
    }
    if (pfp) {
      const masked = maskDate(pfp.value || '');
      if (pfp.value !== masked) pfp.value = masked;
      extractedItems[idx].fecha_pago = masked;
      const td = getTd(idx, 'fecha_pago');
      if (td) td.textContent = masked || '';
    }
    if (xFlete) extractedItems[idx].flete = xFlete.value;
    if (xFob) extractedItems[idx].fob = xFob.value;
    if (xSobr) extractedItems[idx].sobreseguro = xSobr.value;
    if (xNroF) extractedItems[idx].nro_factura = xNroF.value;
    if (xDesc) extractedItems[idx].descripcion = xDesc.value;
    if (xOrig) extractedItems[idx].origen = xOrig.value;
    if (xDest) extractedItems[idx].destino = xDest.value;
    if (xEtd)  extractedItems[idx].etd = xEtd.value;
    if (xEta)  extractedItems[idx].eta = xEta.value;
    if (xIp) extractedItems[idx].ip_ipl_ipf = xIp.value;
    if (xProv) extractedItems[idx].proveedor = xProv.value;
    if (xRuta) extractedItems[idx].ruta = xRuta.value;
    if (xPuer) extractedItems[idx].puerto_embarque = xPuer.value;
    if (xEmba) extractedItems[idx].embalaje = xEmba.value;
    if (xCert) extractedItems[idx].certificado = xCert.value;
    scheduleAutoSave();
  });

  // Limpiar tabla
  btnClear?.addEventListener('click', async (e) => {
    e.preventDefault();
    if (window.Swal) {
      const res = await Swal.fire({
        title: '¿Estás seguro?',
        text: 'Se eliminarán todas las pólizas cargadas.',
        icon: 'warning',
        showCancelButton: true,
        confirmButtonText: 'Sí, eliminar todo',
        cancelButtonText: 'Cancelar',
        background: getComputedStyle(document.documentElement).getPropertyValue('--card-bg').trim() || '#ffffff',
        color: getComputedStyle(document.documentElement).getPropertyValue('--text-main').trim() || '#374151',
        customClass: { popup: 'anadir-poliza-clear-swal' }
      });
      if (!res.isConfirmed) return;
    } else {
      if (!confirm('¿Estás seguro de eliminar todas las pólizas cargadas?')) return;
    }
    resetAddPolizaView();
  });

  tbody.addEventListener('click', async (e) => {
    // Handler para botón "Ver más" — expandir/colapsar campos adicionales
    const btnVerMas = e.target.closest('.btn-ver-mas');
    if (btnVerMas) {
      if (!canUseExtraFields()) return;
      const idx = Number(btnVerMas.dataset.index);
      if (!Number.isFinite(idx)) return;
      const tr = tbody.querySelectorAll('tbody tr')[idx] || tbody.querySelectorAll('tr')[idx];
      const pane = tr?.querySelector('.extra-fields-pane');
      if (!pane) return;
      const isOpen = pane.classList.toggle('open');
      btnVerMas.classList.toggle('expanded', isOpen);
      const lblSpan = btnVerMas.querySelector('span');
      if (lblSpan) lblSpan.textContent = isOpen ? 'Ver menos' : 'Ver más';
      if (isOpen) expandedRows.add(idx); else expandedRows.delete(idx);
      return;
    }

    const btn = e.target.closest('.act-find-pdf');
    if (!btn) return;
    const idx = Number(btn.dataset.index);
    if (!Number.isFinite(idx)) return;
    const td = tbody.querySelector(`td[data-index="${idx}"][data-field="recibo"]`);
    const query = (td?.textContent || '').trim();
    if (!query) return;
    let url = '';
    let label = 'PDF';
    if (lastUploadedFilename) {
      const safe = encodeURIComponent(lastUploadedFilename);
      let page = '';
      try {
        const qs = new URLSearchParams({ filename: lastUploadedFilename, q: query }).toString();
        const r = await fetch(`/api/pdf/search?${qs}`);
        const j = await r.json().catch(() => ({}));
        if (j && j.ok && j.page) page = String(j.page);
      } catch (_) {}
      url = `/uploads/${safe}${page ? `#page=${page}&search=${encodeURIComponent(query)}` : `#search=${encodeURIComponent(query)}`}`;
      label = `PDF: ${__basename(lastUploadedFilename)}`;
    } else if (fileEl?.files?.[0]) {
      const blobUrl = URL.createObjectURL(fileEl.files[0]);
      url = `${blobUrl}#search=${encodeURIComponent(query)}`;
      label = `PDF local: ${fileEl.files[0].name}`;
    } else {
      showInfoDialog('Sin PDF', 'Aún no hay PDF para buscar. Sube uno primero.');
      return;
    }
    const titleEl = document.getElementById('pdfModalLabel');
    if (titleEl) titleEl.textContent = label;
    if (typeof window.openPdfInModal === 'function') {
      window.openPdfInModal(url);
    } else {
      window.open(url, '_blank', 'noopener');
    }
  });

  // Agregar póliza
  btnAgregarPoliza?.addEventListener('click', () => {
    const formaPago = tipoPagoTopEl?.value || '';
    const estado    = estadoTopEl?.value || 'PENDIENTE';
    // const ramoTop   = (ramoProductoTopEl?.value || '').trim(); // REMOVED
    const pctCC     = (pctComCompaniaEl?.value || '').trim();
    const pctSA     = (pctComSubAgenteEl?.value || '').trim() || '100';
    const nroOpTop  = (nroOperacionTopEl?.value || '').trim(); // NUEVO

    const blank = normalizeItem({
      numero_poliza: '',
      recibo: '',
      nro: nroOpTop, // prellenar con global
      colectivo_asegurado: '',
      asegurada: (aseguradaTopEl?.value || '').trim(),
      motivo: (motivoTopEl?.value || '').trim(),
      inicio_vigencia: '',
      vencimiento: '',
      moneda: '',
      fecha_emision: '',
      //ultimo_dia_pago: '',
      fecha_vencimiento: '',   // agregado: permite editar/ver la columna
      factura: '',
      fecha_pago: '',
      prima_neta: '',
      prima_comercial: '',
      prima_comercial_igv: '',
      // Campo 'ramo' debe ser independiente: lo dejamos vacío
      ramo: '',
      // Prellenamos 'ramos_producto' con el del cliente si existe
      ramos_producto: (window.selectedCliente && window.selectedCliente.ramos_producto) || '',
      forma_pago: formaPago,
      estado: estado,
      comision_compania_pct: pctCC,
      comision_compania_importe: '',
      comision_subagente_pct: pctSA,
      comision_subagente_importe: '',
      // Campos adicionales (expandibles con "Ver más")
      flete: '',
      fob: '',
      sobreseguro: '',
      nro_factura: '',
      descripcion: '',
      origen: '',
      destino: '',
      etd: '',
      eta: '',
      ip_ipl_ipf: '',
      proveedor: '',
      ruta: '',
      puerto_embarque: '',
      embalaje: '',
      certificado: ''
    });
  
    if (blank.comision_compania_pct && blank.prima_neta) {
      blank.comision_compania_importe = computeCommissionAmount(blank.prima_neta, blank.comision_compania_pct);
    }
    if (blank.comision_subagente_pct && blank.comision_compania_importe) {
      blank.comision_subagente_importe = computeSubAgentCommissionAmount(blank.comision_compania_importe, blank.comision_subagente_pct);
    }

    extractedItems.push(blank);
    render(extractedItems);

    if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);

    const newIndex = extractedItems.length - 1;
    setTimeout(() => {
      const firstCell = tbody.querySelector(`td[data-index="${newIndex}"][data-field="recibo"]`);
      firstCell?.focus();
    }, 0);

    scheduleAutoSave();
  });

  // ===== FUNCIONES AUXILIARES DE UPLOAD (reutilizables single/multi) =====
  async function __parseResponseJson(r) {
    const ct = (r.headers.get('content-type') || '').toLowerCase();
    const rawText = await r.text();
    if (ct.includes('application/json')) return JSON.parse(rawText);
    try { return JSON.parse(rawText); } catch (e) { return rawText; }
  }
  async function __askPdfPasswordOrSkip(file) {
    if (!window.Swal) {
      const pw = prompt('Este PDF está protegido. Ingresa contraseña (deja vacío y cancela para omitir):');
      if (pw === null) return { action: 'cancel' };
      if (pw === '') return { action: 'attach' };
      return { action: 'password', value: pw };
    }
    const swalChoice = await Swal.fire({
      title: 'PDF protegido',
      text: (file ? `El archivo "${file.name}" requiere contraseña. ` : 'Este PDF requiere contraseña. ') +
            '¿Deseas anexarlo sin extraer o ingresar contraseña para extraer?',
      showDenyButton: true,
      showCancelButton: true,
      confirmButtonText: 'Ingresar contraseña',
      denyButtonText: 'Anexar sin extraer',
      cancelButtonText: 'Cancelar',
      allowOutsideClick: false
    });
    if (swalChoice.isDenied) return { action: 'attach' };
    if (!swalChoice.isConfirmed) return { action: 'cancel' };
    const pw = await Swal.fire({
      title: 'Ingresar contraseña',
      input: 'password',
      inputLabel: 'Contraseña',
      inputAttributes: { autocapitalize: 'off', autocomplete: 'current-password' },
      showCancelButton: true,
      confirmButtonText: 'Continuar',
      cancelButtonText: 'Cancelar',
      allowOutsideClick: false
    });
    if (!pw.isConfirmed) return { action: 'cancel' };
    return { action: 'password', value: pw.value || '' };
  }
  function __buildFormDataUpload(file, password) {
    const fd = new FormData();
    fd.append('file', file);
    if (issuerEl && issuerEl.value) fd.append('issuer', issuerEl.value);
    if (password) fd.append('pdf_password', password);
    fd.append('include_cuota_meta', '1');
    // Debug únicamente si se activa explícitamente en la consola.
    if (window.PDF_EXTRACTION_DEBUG === true) fd.append('debug', '1');
    return fd;
  }
  async function uploadPdfSingleWithPasswordFlow(file) {
    const logServerDebug = (payload) => {
      if (payload && Array.isArray(payload.debug)) payload.debug.forEach(l => console.log('[server]', l));
    };
    let fd = __buildFormDataUpload(file, null);
    let r = await fetch('/upload', { method: 'POST', body: fd });
    let payload = await __parseResponseJson(r);
    logServerDebug(payload);
    if (!r.ok && payload && payload.need_password) {
      const step = await __askPdfPasswordOrSkip(file);
      if (step.action === 'attach') return { ok: false, action: 'attach' };
      if (step.action === 'cancel') return { ok: false, action: 'cancel', errorMsg: 'Extracción cancelada por el usuario.' };
      const fd2 = __buildFormDataUpload(file, step.value);
      r = await fetch('/upload', { method: 'POST', body: fd2 });
      payload = await __parseResponseJson(r);
      logServerDebug(payload);
      if (!r.ok) {
        const msg = typeof payload === 'string' ? payload : (payload && payload.error) || 'Error al extraer datos con contraseña.';
        return { ok: false, action: 'error', errorMsg: msg };
      }
    } else if (!r.ok) {
      const msg = typeof payload === 'string' ? payload : (payload && payload.error) || 'Error al extraer datos.';
      return { ok: false, action: 'error', errorMsg: msg };
    }
    const serverTiming = r.headers.get('Server-Timing');
    if (serverTiming) console.info('[PDF servidor ms]', serverTiming);
    return { ok: true, action: 'ok', payload, response: r };
  }
  function __extractItemsFromPayload(payload) {
    let items = [];
    if (payload && payload.items && Array.isArray(payload.items)) {
      items = payload.items.map(normalizeItem);
    } else if (payload && payload.fields && typeof payload.fields === 'object') {
      items = [normalizeItem(payload.fields)];
    }
    return items;
  }
  function applyGlobalDefaultsToItems(items) {
    const tipoPago = tipoPagoTopEl?.value || '';
    const estado   = estadoTopEl?.value || 'PENDIENTE';
    const pctCC    = pctComCompaniaEl?.value || '';
    const pctSA    = pctComSubAgenteEl?.value || '100';
    const impSA    = impComSubAgenteEl?.value || '';
    const defaultProducto = (window.selectedCliente && window.selectedCliente.ramos_producto) || '';
    const globalSinPrima = isNeteoTipoDoc(tipoDocTopEl?.value || '')
      || String(tipoPago || '').trim().toUpperCase() === 'SIN PRIMA'
      || String(estado || '').trim().toUpperCase() === 'SIN PRIMA';
    return items.map(it => {
      const sinPrima = globalSinPrima || __itemSinPrimaFlag(it);
      const pctCCFinal = sinPrima ? 0 : (pctCC || (it.comision_compania_pct || ''));
      let primaNeta = it.prima_neta;
      let primaComercial = it.prima_comercial;
      let primaComercialIgv = firstFilledValue(it.prima_comercial_igv, it.prima_total, it.monto);
      let monto = it.monto;
      let primaTotal = it.prima_total;
      let importeCC = 0;
      if (sinPrima) {
        primaNeta = 0;
        primaComercial = 0;
        primaComercialIgv = 0;
        primaTotal = 0;
        monto = 0;
      } else {
        importeCC = pctCCFinal ? computeCommissionAmount(primaNeta, pctCCFinal) : (it.comision_compania_importe || '');
      }
      const pctSAFinal = sinPrima
        ? 0
        : ((it.comision_subagente_pct && it.comision_subagente_pct.toString().trim() !== '') ? it.comision_subagente_pct : pctSA);
      const importeSA = sinPrima
        ? 0
        : ((pctSAFinal && importeCC) ? computeSubAgentCommissionAmount(importeCC, pctSAFinal) : (it.comision_subagente_importe || impSA));
      const rProd = (it.ramos_producto && it.ramos_producto.trim()) ? it.ramos_producto : defaultProducto;
      const out = {
        ...it,
        ramos_producto: rProd,
        forma_pago: (sinPrima ? 'SIN PRIMA' : (tipoPago || it.forma_pago || '')),
        estado: (sinPrima ? 'SIN PRIMA' : (estado || it.estado || 'PENDIENTE')),
        prima_neta: primaNeta,
        prima_comercial: primaComercial,
        prima_comercial_igv: primaComercialIgv,
        prima_total: primaTotal,
        monto: monto,
        comision_compania_pct: pctCCFinal,
        comision_compania_importe: importeCC,
        comision_subagente_pct: pctSAFinal,
        comision_subagente_importe: importeSA,
      };
      if (sinPrima) {
        out.factura = '';
        out.fecha_pago = '';
        out.fecha_factura = '';
        out.ultimo_dia_pago = '';
        out.cuotas = [];
      }
      return out;
    });
  }
  async function inferIssuerForItems(items, providerHint) {
    await ensureIssuerOptionsLoaded();
    const issuerOpts = getIssuerOptions();
    const pickLPVVariantByText = (txt) => {
      const t = (txt || '').toString().toLowerCase();
      if (t.includes('eps') || t.includes('entidad prestadora') || t.includes('salud') || t.includes('lpeps')) return 'lpv-eps';
      if (t.includes('vida') && t.includes('ley')) return 'lpv-pension';
      if (t.includes('vida')) return 'lpv-vida';
      if (t.includes('pension') || t.includes('pensión')) return 'lpv-pension';
      return 'positiva';
    };
    const pickCrecerVariantByText = () => 'crecer';
    const preferOption = (val, label) => {
      const v = (val || '').trim();
      if (v && issuerOpts.some(o => o.value === v)) return v;
      const l = (label || '').trim();
      if (l) {
        const byText = issuerOpts.find(o => (o.text || '').toLowerCase() === l.toLowerCase());
        if (byText) return byText.value;
        const inc = issuerOpts.find(o => (o.text || '').toLowerCase().includes(l.toLowerCase()));
        if (inc) return inc.value;
      }
      return v || '';
    };
    const normIssuerText = (text) => {
      const s = (text || '').toString().toLowerCase();
      try { return s.normalize('NFD').replace(/[\u0300-\u036f]/g, ''); } catch (e) { return s; }
    };
    const hasToken = (normText, token) => {
      const t = normIssuerText(normText);
      const re = new RegExp(`(^|[^a-z0-9])${token}([^a-z0-9]|$)`);
      return re.test(t);
    };
    const detectSlugFromText = (text) => {
      const t = (text || '').toString().toLowerCase();
      if (!t) return '';
      if (hasToken(t, 'rimac')) return 'rimac';
      if (t.includes('hdi')) return 'hdi';
      if (t.includes('ohio')) return 'ohio';
      if (t.includes('qualitas') || t.includes('quálitas')) return 'qualitas';
      if (t.includes('avla')) return 'avla';
      if (t.includes('grandia') && t.includes('eps')) return 'grandia-eps';
      if (t.includes('crecer')) return pickCrecerVariantByText(t);
      if (t.includes('sanitas')) return 'sanitas';
      if (t.includes('mapfre')) return 'mapfre';
      if (t.includes('pacifico') || t.includes('pacífico')) return 'pacifico';
      if (t.includes('la positiva') || t.includes('positiva') || t.includes('lpv') || t.includes('lpeps')) return pickLPVVariantByText(t);
      if (t.includes('protecta') || t.includes('proctecta')) return 'proctecta';
      return '';
    };
    const inferIssuerForItem = (it, provider) => {
      const p = (provider || '').toString();
      const haystack = [
        it.cia, it.aseguradora, it.asegurado, it.asegurada, it.colectivo_asegurado,
        it.producto, it.ramos_producto, it.ramo, p
      ].filter(Boolean).join(' | ');
      const slug = detectSlugFromText(haystack);
      if (slug) return preferOption(slug, slug);
      const t = haystack.toLowerCase();
      const inc = issuerOpts.find(o => (o.text || '').toLowerCase() && t.includes((o.text || '').toLowerCase()));
      return inc ? inc.value : '';
    };
    return items.map(it => {
      const already = ((it.cia_value || '').trim() || (it.cia || '').trim());
      if (already) return it;
      const val = inferIssuerForItem(it, providerHint || '');
      if (!val) return it;
      const opt = issuerOpts.find(o => o.value === val);
      return { ...it, cia_value: val, cia: (opt ? opt.text : (it.cia || '')) || it.cia };
    });
  }
  async function postExtractFinalize(newItems, sourceFilesArr, startTsForElapsed, processedPdfCount, totalPdfCount, errorsList, opts) {
    const appendMode = !!(opts && opts.appendMode);
    const baseItems = appendMode ? (extractedItems || []).slice() : [];
    const oldCount = baseItems.length;

    let newItemsProcessed = applyGlobalDefaultsToItems(newItems || []);
    let firstProvider = null;
    if (sourceFilesArr && sourceFilesArr._providers && sourceFilesArr._providers.length) {
      for (const p of sourceFilesArr._providers) {
        if (p) { firstProvider = p; setIssuerFromProvider(p); break; }
      }
    }
    const tIssuer = performance.now();
    newItemsProcessed = await inferIssuerForItems(newItemsProcessed, firstProvider || '');
    console.info('[PDF tiempo] Aseguradora ms:', Math.round(performance.now() - tIssuer));
    const tPolicy = performance.now();
    newItemsProcessed = await hydratePolicyDataFromPolizas(newItemsProcessed);
    console.info('[PDF tiempo] Historial ms:', Math.round(performance.now() - tPolicy));

    const combined = appendMode ? baseItems.concat(newItemsProcessed) : newItemsProcessed;
    extractedItems = combined;
    const tRender = performance.now();
    render(extractedItems);
    console.info('[PDF tiempo] Render ms:', Math.round(performance.now() - tRender));
    const tCuotas = performance.now();

    try {
      const hasAnyCuotas = (extractedItems || []).some(it => Array.isArray(it.cuotas) && it.cuotas.length > 0);
      if (!hasAnyCuotas && sourceFilesArr && sourceFilesArr.length) {
        const lastFile = sourceFilesArr[sourceFilesArr.length - 1];
        if (lastFile) {
          const meta = sourceFilesArr._cuotaMeta?.get(lastFile) ?? await extractFacturaMetaFromFile(lastFile);
          if (meta && Array.isArray(meta.cuotas) && meta.cuotas.length > 0) applyFacturaMeta(meta);
        }
      }
    } catch (e) { console.error('Error extracting cronograma de cuotas:', e); }
    console.info('[PDF tiempo] Cuotas ms:', Math.round(performance.now() - tCuotas));
    const tCommission = performance.now();

    try {
      const indices = appendMode
        ? Array.from({ length: newItemsProcessed.length }, (_, i) => oldCount + i)
        : extractedItems.map((_, i) => i);
      const fillPromises = indices.map(async (idx) => {
        const it = extractedItems[idx];
        if (!it) return;
        const hasPct = it.comision_compania_pct !== undefined && it.comision_compania_pct !== null && String(it.comision_compania_pct).trim() !== '';
        if (!hasPct) await fetchCommissionPct(idx);
      });
      await Promise.all(fillPromises);
    } catch (e) { console.error('Error autocompleting commissions:', e); }
    console.info('[PDF tiempo] Comisiones ms:', Math.round(performance.now() - tCommission));

    const elapsedSecs = ((performance.now() - startTsForElapsed) / 1000).toFixed(2);
    if (hint) {
      const totalPdfTxt = totalPdfCount > 1 ? ` de ${totalPdfCount} PDF${totalPdfCount !== 1 ? 's' : ''}` : '';
      const procPdfTxt = totalPdfCount > 1 ? ` (${processedPdfCount} procesados${totalPdfTxt})` : '';
      const errTxt = (errorsList && errorsList.length) ? ` ${errorsList.length} con error` : '';
      const totalFinal = combined.length;
      if (appendMode) {
        const addedN = newItemsProcessed.length;
        hint.textContent = addedN
          ? `Se agregaron ${addedN} ítem(s) nuevos${procPdfTxt}. Total: ${totalFinal}. En ${elapsedSecs}s.${errTxt} Revisa y guarda.`
          : `No se agregaron ítems. Total actual: ${totalFinal}. Procesado en ${elapsedSecs}s.${errTxt}`;
      } else {
        hint.textContent = totalFinal
          ? `Se extrajeron ${totalFinal} ítem(s)${procPdfTxt} en ${elapsedSecs}s.${errTxt} Revisa y guarda.`
          : `Sin datos. Procesado en ${elapsedSecs}s.${errTxt}`;
      }
    }
  }

  async function processPdfFiles(files, opts) {
    const options = opts || {};
    const appendMode = !!options.appendMode;
    const allowMultiForNonKevin = !!options.allowMultiForNonKevin;
    const fileElRef = options.fileElRef || null;
    const btnRef = options.btnRef || btnUpload;
    const btnLabel = options.btnLabel || (appendMode ? 'Extraer y Acumular' : 'Extraer datos');
    const loadingMsg = options.loadingMsg || null;

    const arr = Array.isArray(files) ? files.filter(Boolean) : [];
    if (!arr.length) { alert('Selecciona al menos un PDF.'); return; }
    if (!allowMultiForNonKevin && !IS_KEVIN_USER && arr.length > 1) {
      alert('Por favor selecciona solo 1 PDF a la vez. La carga de múltiples PDFs está habilitada solo para usuarios autorizados.');
      return;
    }
    const totalN = arr.length;
    const startTs = performance.now();
    if (btnRef) {
      btnRef.disabled = true;
      btnRef.innerHTML = `<span class="spinner-border spinner-border-sm me-2"></span>Procesando…`;
    }
    if (issuerEl) issuerEl.disabled = true;
    if (fileElRef) fileElRef.disabled = true;
    if (btnUpload && btnUpload !== btnRef) btnUpload.disabled = true;
    if (btnUploadAppend && btnUploadAppend !== btnRef) btnUploadAppend.disabled = true;

    const swalMsg = loadingMsg || (appendMode
      ? (totalN > 1 ? `Agregando ${totalN} PDFs al listado…` : 'Agregando PDF y acumulando…')
      : (totalN > 1 ? `Procesando ${totalN} PDFs…` : 'Procesando PDF…'));
    openLoadingSwal(swalMsg, { totalFiles: totalN });

    let allItems = [];
    const errors = [];
    const processedFilesForMeta = [];
    processedFilesForMeta._providers = [];
    processedFilesForMeta._cuotaMeta = new Map();
    let processedOkCount = 0;

    try {
      for (let i = 0; i < totalN; i++) {
        const file = arr[i];
        setLoadingSwalProgress(i + 1, totalN, file ? file.name : '', appendMode ? 'Subiendo (modo acumular)…' : 'Subiendo…');
        let result;
        try {
          const tUpload = performance.now();
          result = await uploadPdfSingleWithPasswordFlow(file);
          console.info('[PDF tiempo] Upload y extracción ms:', Math.round(performance.now() - tUpload));
        } catch (netErr) {
          console.error('[upload] network error for file', (file && file.name), netErr);
          errors.push({ name: (file && file.name) || `PDF ${i+1}`, msg: 'No se pudo conectar con el servidor.' });
          continue;
        }
        if (!result.ok) {
          if (result.action === 'attach') {
            allAnexos.push(file);
            if (typeof renderAnexosList === 'function') renderAnexosList();
            else if (anexosListEl) anexosListEl.innerHTML = '';
            setLoadingSwalProgress(i + 1, totalN, file ? file.name : '', 'Anexado sin extraer.');
            continue;
          }
          if (result.action === 'cancel') {
            errors.push({ name: (file && file.name) || `PDF ${i+1}`, msg: result.errorMsg || 'Cancelado por el usuario.' });
            setLoadingSwalProgress(i + 1, totalN, file ? file.name : '', 'Cancelado.');
            continue;
          }
          errors.push({ name: (file && file.name) || `PDF ${i+1}`, msg: result.errorMsg || 'Error desconocido.' });
          setLoadingSwalProgress(i + 1, totalN, file ? file.name : '', 'Error.');
          continue;
        }
        const payload = result.payload;
        if (payload && typeof payload.filename === 'string') lastUploadedFilename = payload.filename;
        if (payload && payload.provider) processedFilesForMeta._providers.push(payload.provider);
        processedFilesForMeta.push(file);
        if (payload && payload.cuota_meta && typeof payload.cuota_meta === 'object') {
          processedFilesForMeta._cuotaMeta.set(file, normalizeFacturaMeta(payload.cuota_meta));
        }
        processedOkCount++;
        let pdfItems = __extractItemsFromPayload(payload);
        pdfItems.forEach(item => {
          item.motivo = file.name || '';
        });
        console.log(`[upload-${appendMode?'append':'replace'}] PDF ${i+1}/${totalN} "${file ? file.name : ''}" items:`, pdfItems.length);
        if (pdfItems.length) {
          setLoadingSwalProgress(i + 1, totalN, file ? file.name : '', `+${pdfItems.length} ítem(s) ${appendMode ? 'agregados' : 'extraídos'}.`);
          allItems = allItems.concat(pdfItems);
        } else {
          setLoadingSwalProgress(i + 1, totalN, file ? file.name : '', 'Sin ítems detectados.');
        }
      }

      await postExtractFinalize(allItems, processedFilesForMeta, startTs, processedOkCount, totalN, errors, { appendMode });
      if (errors.length && window.Swal) {
        const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
        const bullets = errors.slice(0, 8).map(e => `• <b>${String(e.name).replace(/</g,'&lt;')}</b>: ${String(e.msg).replace(/</g,'&lt;')}`).join('<br>');
        const more = errors.length > 8 ? `<br><span class="text-muted small">… y ${errors.length - 8} más</span>` : '';
        Swal.fire({
          icon: 'warning',
          title: appendMode ? 'Agregado con advertencias' : 'Se completó con advertencias',
          html: `${allItems.length ? (appendMode ? `Se agregaron <b>${allItems.length}</b> ítems. Total: <b>${extractedItems.length}</b>.<br><br>` : `Se extrajeron <b>${allItems.length}</b> ítems correctamente.<br><br>`) : (appendMode ? 'No se agregaron ítems.<br><br>' : 'No se extrajeron ítems.<br><br>')}Los siguientes PDFs tuvieron problemas:<br><br>${bullets}${more}`,
          confirmButtonText: 'Entendido',
          confirmButtonColor: '#3b82f6',
          background: isDark ? '#1a1a1a' : '#ffffff',
          color: isDark ? '#ffffff' : '#333333',
          customClass: { popup: 'rounded-4', confirmButton: 'rounded-pill px-4' }
        });
      }
    } catch (e) {
      console.error('[upload-processor] fatal processing error:', e);
      alert('Error procesando los PDFs. Por favor revisa la consola o intenta nuevamente.');
    } finally {
      closeLoadingSwal();
      if (btnRef) {
        btnRef.disabled = false;
        btnRef.textContent = btnLabel;
      }
      if (issuerEl) issuerEl.disabled = false;
      if (fileElRef) fileElRef.disabled = false;
      if (btnUpload && btnUpload !== btnRef) btnUpload.disabled = false;
      if (btnUploadAppend && btnUploadAppend !== btnRef) btnUploadAppend.disabled = false;
      if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
      scheduleAutoSave();
    }
  }

  // Upload handler PRINCIPAL: reemplazo normal (pregunta si hay items, Kevin e INCLUSIÓN)
  btnUpload?.addEventListener('click', async () => {
    const files = Array.from(fileEl?.files || []).filter(f => f);
    if (!files.length) { alert('Selecciona al menos un PDF.'); return; }

    const inclusionMode = isInclusionModeActive();
    if (files.length > 1) {
      if (!IS_KEVIN_USER || !inclusionMode) {
        alert('La carga de múltiples PDFs solo está habilitada para Kevin y cuando Tipo Doc = INCLUSIÓN.');
        return;
      }
    }

    let appendMode = false;
    if (inclusionMode && IS_KEVIN_USER && extractedItems && extractedItems.length > 0 && window.Swal) {
      const hasPrev = extractedItems.length;
      const choice = await Swal.fire({
        icon: 'question',
        title: `${hasPrev} ítem(s) ya extraído(s) (Inclusión)`,
        html: `¿Qué deseas hacer con los <b>${hasPrev}</b> ítems existentes?<br><br>
               <b>REEMPLAZAR</b>: elimina lo anterior y carga solo lo nuevo.<br>
               <b>ACUMULAR</b>: suma lo nuevo a lo que ya tienes (también puedes usar el botón verde inferior).`,
        showDenyButton: true,
        showCancelButton: true,
        confirmButtonText: 'Reemplazar',
        denyButtonText: 'Acumular',
        cancelButtonText: 'Cancelar',
        confirmButtonColor: '#3b82f6',
        denyButtonColor: '#15803d',
        cancelButtonColor: '#64748b'
      });
      if (choice.isDismissed) return;
      appendMode = !!choice.isDenied;
    }
    await processPdfFiles(files, {
      appendMode,
      fileElRef: fileEl,
      btnRef: btnUpload,
      btnLabel: 'Extraer datos'
    });
  });

  // Upload handler SECUNDARIO: siempre ACUMULAR (Kevin)
  btnUploadAppend?.addEventListener('click', async () => {
    const files = Array.from(fileElAppend?.files || []).filter(f => f);
    if (!files.length) { alert('Selecciona al menos un PDF para acumular.'); return; }
    await processPdfFiles(files, {
      appendMode: true,
      allowMultiForNonKevin: false,
      fileElRef: fileElAppend,
      btnRef: btnUploadAppend,
      btnLabel: 'Extraer y Acumular'
    });
    // limpiar el selector append tras usarlo para evitar doble-procesamiento
    if (fileElAppend) try { fileElAppend.value = ''; } catch (_) {}
  });

  // Preseleccionar subagente si viene del servidor
  if (subAgenteEl && window.selectedCliente) {
    subAgenteEl.value = window.selectedCliente.subagente || '';
  }

  function showInfoDialog(title, text) {
    const isDark = document.documentElement.getAttribute('data-theme') === 'dark';
    if (window.Swal) {
      Swal.fire({
        icon: 'info',
        title: title || 'Aviso',
        text: text || '',
        confirmButtonText: 'Aceptar',
        confirmButtonColor: '#3b82f6',
        background: isDark ? '#1a1a1a' : '#ffffff',
        color: isDark ? '#ffffff' : '#333333',
        customClass: {
          popup: 'rounded-4',
          confirmButton: 'rounded-pill px-4'
        }
      });
      return;
    }
    alert(text || title || 'Aviso');
  }

  btnEditAseguradaTopEl?.addEventListener('click', () => {
    if (!aseguradaTopEl) return;
    aseguradaTopEl.readOnly = false;
    btnEditAseguradaTopEl.classList.add('d-none');
    aseguradaTopEl.focus();
    if (typeof aseguradaTopEl.select === 'function') aseguradaTopEl.select();
  });

  aseguradaTopEl?.addEventListener('input', () => {
    aseguradaTopDirty = true;
    syncAseguradaTopToItems(extractedItems, true);
    if (String(aseguradaTopEl.value || '').trim() === '') {
      syncAseguradaTopLock(false);
    }
    scheduleAutoSave();
  });

  motivoTopEl?.addEventListener('input', () => {
    motivoTopDirty = true;
    syncMotivoTopToItems(extractedItems, true);
    scheduleAutoSave();
  });

  syncAseguradaTopLock(true);

  // % Comisión Cía superior → recalcular todas las filas
  pctComCompaniaEl?.addEventListener('input', () => {
    const pct = pctComCompaniaEl.value || '';
    if (!extractedItems || !extractedItems.length) {
      if (impComCompaniaEl) impComCompaniaEl.value = '';
      return;
    }
    extractedItems = extractedItems.map(it => {
      const copy = {
        ...it,
        comision_compania_pct: pct,
        comision_compania_importe: pct ? computeCommissionAmount(it.prima_neta, pct) : (it.comision_compania_importe || '')
      };
      setCompanyCommissionSource(copy, pct ? 'manual' : '');
      return copy;
    });
    render(extractedItems);
    if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
    scheduleAutoSave();
  });

  // Modal PDF
  const btnVerPDF = document.getElementById('btnVerPDF');
  const pdfModalEl = document.getElementById('pdfModal');
  const pdfFrameEl = document.getElementById('pdfFrame');
  const pdfOpenNewTabEl = document.getElementById('pdfOpenNewTab');
  let pdfModalInstance = null;
  if (pdfModalEl && window.bootstrap) {
    pdfModalInstance = new bootstrap.Modal(pdfModalEl, { backdrop: 'static' });
  }

  btnVerPDF?.addEventListener('click', () => {
    let src = '';
    let label = 'Vista de PDF';
    if (lastUploadedFilename) {
      const safe = encodeURIComponent(lastUploadedFilename);
      src = `/uploads/${safe}`; // ruta servidor
      label = `PDF: ${__basename(lastUploadedFilename)}`;
    } else if (fileEl?.files?.[0]) {
      const blobUrl = URL.createObjectURL(fileEl.files[0]);
      src = blobUrl;
      label = `PDF local (no subido): ${fileEl.files[0].name}`;
    } else {
      showInfoDialog('Sin PDF', 'Aún no hay PDF para visualizar. Sube uno primero.');
      return;
    }

    if (pdfFrameEl) pdfFrameEl.src = src;
    if (pdfOpenNewTabEl) pdfOpenNewTabEl.href = src;
    const titleEl = document.getElementById('pdfModalLabel');
    if (titleEl) titleEl.textContent = label;

    if (pdfModalInstance) {
      pdfModalInstance.show();
    } else {
      window.open(src, '_blank', 'noopener');
    }
  });

  pdfModalEl?.addEventListener('hidden.bs.modal', () => {
    try { if (pdfFrameEl) pdfFrameEl.src = 'about:blank'; } catch (e) {}
  });

  function __rowFieldValue(index, field) {
    const td = getTd(index, field);
    if (!td) {
      const v = extractedItems && extractedItems[index] ? extractedItems[index][field] : '';
      return (v == null) ? '' : String(v).trim();
    }
    const sel = td.querySelector('select');
    if (sel) return (sel.value || '').toString().trim();
    const inp = td.querySelector('input');
    if (inp) return (inp.value || '').toString().trim();
    return (td.textContent || '').toString().trim();
  }

  function __focusRowField(index, field) {
    const td = getTd(index, field);
    if (!td) return;
    const el = td.querySelector('input,select') || td;
    try { el.focus(); } catch (_) {}
  }

  function __focusFacturaFecha(index, kind, cuotaIndex) {
    const trs = tbody ? tbody.querySelectorAll('tr') : null;
    const tr = trs && trs[index] ? trs[index] : null;
    let el = null;
    if (tr) {
      if (kind === 'factura') {
        el =
          (Number.isFinite(cuotaIndex) ? tr.querySelector(`.cuota-factura[data-index="${index}"][data-cuota-index="${cuotaIndex}"]`) : null) ||
          tr.querySelector('.pane-factura') ||
          getTd(index, 'factura');
      } else {
        el =
          (Number.isFinite(cuotaIndex) ? tr.querySelector(`.cuota-fecha[data-index="${index}"][data-cuota-index="${cuotaIndex}"]`) : null) ||
          tr.querySelector('.pane-fecha') ||
          getTd(index, 'fecha_pago');
      }
    }
    try { (el || {}).focus?.(); } catch (_) {}
    if (!el) __focusRowField(index, kind === 'factura' ? 'factura' : 'fecha_pago');
  }

  function __warnMissing(title, text, focusFn) {
    if (window.Swal) Swal.fire({ icon: 'warning', title, text });
    else alert(text);
    try { if (typeof focusFn === 'function') focusFn(); } catch (_) {}
  }

  function __validateBeforeSave() {
    if (!lastUploadedFilename && (!fileEl || !fileEl.files || !fileEl.files[0])) {
      if (window.Swal) {
        Swal.fire({
          icon: 'warning',
          title: 'Falta cargar póliza',
          html: 'No se ha cargado ningún PDF de póliza.<br><br><strong>Por favor:</strong><ol class="text-start mt-2 mb-0"><li>Selecciona un archivo PDF en la zona de carga superior</li><li>Haz clic en <b>"Extraer Datos"</b> para procesarlo</li><li>Verifica que los datos aparezcan en la tabla</li><li>Luego intenta guardar nuevamente</li></ol>',
          confirmButtonText: 'Entendido',
          confirmButtonColor: '#3b82f6',
          didClose: () => {
            try { fileEl?.focus(); } catch (_) {}
            try { fileEl?.scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (_) {}
          }
        });
      } else {
        alert('No se ha cargado ningún PDF de póliza. Selecciona un PDF, extrae los datos y luego guarda.');
        try { fileEl?.focus(); } catch (_) {}
      }
      return false;
    }

    if (!extractedItems || extractedItems.length === 0) {
      if (window.Swal) {
        Swal.fire({
          icon: 'warning',
          title: 'Sin datos extraídos',
          html: 'La tabla de datos extraídos está vacía.<br><br><strong>Posibles soluciones:</strong><ol class="text-start mt-2 mb-0"><li>Verifica que hayas seleccionado el PDF correcto</li><li>Haz clic en <b>"Extraer Datos"</b> nuevamente</li><li>Si el PDF está protegido, ingresa la contraseña cuando se te solicite</li><li>Revisa que el archivo no esté dañado o en blanco</li></ol>',
          confirmButtonText: 'Re-extraer PDF',
          confirmButtonColor: '#8b5cf6',
          showCancelButton: true,
          cancelButtonText: 'Cancelar',
          cancelButtonColor: '#64748b'
        }).then((res) => {
          if (res.isConfirmed) {
            try {
              if (btnUpload) btnUpload.click();
            } catch (_) {}
          }
        });
      } else {
        alert('No hay datos para guardar. Extrae primero el PDF.');
      }
      return false;
    }

    const tipoDocSel = (tipoDocTopEl?.value || '').toString().trim();
    if (!tipoDocSel) {
      __warnMissing('Falta completar', 'Selecciona el Tipo de Doc antes de guardar.', () => tipoDocTopEl?.focus());
      return false;
    }
    const tipoPagoSel = (tipoPagoTopEl?.value || '').toString().trim();
    if (!tipoPagoSel) {
      __warnMissing('Falta completar', 'Selecciona el Tipo de Pago antes de guardar.', () => tipoPagoTopEl?.focus());
      return false;
    }

    const subAg = (document.getElementById('subAgenteTop')?.value || document.getElementById('subAgente')?.value || '').toString().trim();
    if (!subAg) {
      __warnMissing('Falta completar', 'Selecciona el Sub Agente antes de guardar.', () => document.getElementById('subAgenteTop')?.focus());
      return false;
    }
    const ej = (ejecutivoTopEl?.value || '').toString().trim();
    if (!ej) {
      __warnMissing('Falta completar', 'Selecciona el Ejecutivo de Cuenta antes de guardar.', () => ejecutivoTopEl?.focus());
      return false;
    }

    const tipoVigenciaSeleccionada = resolveTipoVigenciaForSave(extractedItems);
    if (!tipoVigenciaSeleccionada || tipoVigenciaSeleccionada === '__MIXED__') {
      const msg = tipoVigenciaSeleccionada === '__MIXED__'
        ? 'Las filas tienen vigencias distintas. Ajusta Inicio/Fin de vigencia para que sean mensual, trimestral o anual.'
        : 'No se pudo determinar el Tipo de Vigencia. Revisa Inicio y Fin de vigencia (mensual, trimestral o anual).';
      __warnMissing('Tipo de vigencia', msg, () => {});
      return false;
    }

    const required = [
      ['numero_poliza', 'Póliza'],
      ['fecha_emision', 'Fecha Emisión'],
      ['colectivo_asegurado', 'Asegurado'],
      ['cia', 'Cía'],
      ['ramo', 'Ramo'],
      ['ramos_producto', 'Producto'],
      ['moneda', 'Moneda'],
      ['inicio_vigencia', 'Inicio Vigencia'],
      ['vencimiento', 'Fin Vigencia'],
      ['prima_neta', 'Prima Neta'],
      ['prima_comercial', 'Prima Comercial'],
      ['prima_comercial_igv', 'Prima + IGV'],
      ['comision_compania_pct', '% Com. Cía'],
      ['comision_compania_importe', 'Imp. Com. Cía'],
      ['comision_subagente_pct', '% Com. Sub'],
      ['comision_subagente_importe', 'Imp. Com. Sub'],
    ];

    for (let i = 0; i < (extractedItems || []).length; i++) {
      const neta = __rowFieldValue(i, 'prima_neta');
      const pct = __rowFieldValue(i, 'comision_compania_pct');
      const curImp = __rowFieldValue(i, 'comision_compania_importe');
      if (neta && pct && !curImp) {
        const calc = computeCommissionAmount(neta, pct);
        if (calc) {
          if (extractedItems[i]) extractedItems[i].comision_compania_importe = calc;
          const inp = tbody.querySelector(`td[data-index="${i}"][data-field="comision_compania_importe"] .imp-comp`);
          if (inp) inp.value = calc;
        }
      }
      const subPct = __rowFieldValue(i, 'comision_subagente_pct');
      const curSubImp = __rowFieldValue(i, 'comision_subagente_importe');
      const base = __rowFieldValue(i, 'comision_compania_importe') || curImp;
      if (base && subPct && !curSubImp) {
        const calcSub = computeSubAgentCommissionAmount(base, subPct);
        if (calcSub) {
          if (extractedItems[i]) extractedItems[i].comision_subagente_importe = calcSub;
          const inp = tbody.querySelector(`td[data-index="${i}"][data-field="comision_subagente_importe"] .imp-sub`);
          if (inp) inp.value = calcSub;
        }
      }
    }

    for (let i = 0; i < (extractedItems || []).length; i++) {
      for (const [field, label] of required) {
        const v = __rowFieldValue(i, field);
        if (!v) {
          __warnMissing('Campo vacío', `Fila ${i + 1}: "${label}" está vacío.`, () => __focusRowField(i, field));
          return false;
        }
      }
    }

    const tipoPagoNorm = (tipoPagoSel || '').toString().toUpperCase().trim();
    const requierePagoDetallado = ['FINANCIADO', 'CREDITO', 'CARGO EN CUENTA', 'SAFETY PAY', 'PAGO EFECTIVO'].includes(tipoPagoNorm);

    for (let i = 0; i < (extractedItems || []).length; i++) {
      const it = extractedItems[i] || {};
      const cuotas = Array.isArray(it.cuotas) ? it.cuotas : [];
      const rowFiles = (rowFacturasMap?.get(i) || []).filter(Boolean);
      const hasAnyFile = rowFiles.length > 0;

      if (cuotas.length > 0) {
        for (let ci = 0; ci < cuotas.length; ci++) {
          const c = cuotas[ci] || {};
          const fac = (c.factura || '').toString().trim();
          const fec = (c.fecha_pago || '').toString().trim();
          const cup = (c.cupon || '').toString().trim();
          const ven = (c.fecha_vencimiento || '').toString().trim();
          const imp = (c.importe || '').toString().trim();
          const cuotaFile = (() => {
            try {
              const k = getCuotaFileMapKey(i, c);
              return cuotaFacturaFileMap.get(k) || null;
            } catch (_) {
              return null;
            }
          })();

          const tieneArchivoCuota = !!cuotaFile;
          const fileKind = cuotaFile ? getFileKind(cuotaFile) : '';
          const esFactura = fileKind === 'FACTURA';
          const esConvenio = fileKind === 'CONVENIO';

          if (esFactura) {
            if (!fac || !fec) {
              __warnMissing(
                'Falta completar Factura',
                `Fila ${i + 1} - Cuota ${ci + 1}: el archivo adjunto es una FACTURA. Completa "Factura" y "Fecha de Pago" antes de guardar.`,
                () => __focusFacturaFecha(i, !fac ? 'factura' : 'fecha_pago', ci)
              );
              return false;
            }
          }

          if (esConvenio || requierePagoDetallado) {
            if (!cup || !ven || !imp) {
              const faltantes = [];
              if (!cup) faltantes.push('Cupón');
              if (!ven) faltantes.push('Fecha Vencimiento');
              if (!imp) faltantes.push('Importe');
              __warnMissing(
                'Falta completar Convenio/Cuota',
                `Fila ${i + 1} - Cuota ${ci + 1}: completa ${faltantes.join(', ')} antes de guardar. (Tipo de pago: ${tipoPagoSel || '—'})`,
                () => { try { tbody?.querySelectorAll('tr')?.[i]?.querySelector(`.cuota-cupon[data-index="${i}"][data-cuota-index="${ci}"]`)?.focus(); } catch (_) {} }
              );
              return false;
            }
          }

          if (tieneArchivoCuota && !esFactura && !esConvenio) {
            if (!fac || !fec) {
              __warnMissing(
                'Falta completar',
                `Fila ${i + 1} - Cuota ${ci + 1}: hay un archivo adjunto. Completa Factura y Fecha de Pago antes de guardar.`,
                () => __focusFacturaFecha(i, !fac ? 'factura' : 'fecha_pago', ci)
              );
              return false;
            }
          }
        }
      } else {
        const fac = __rowFieldValue(i, 'factura');
        const fec = __rowFieldValue(i, 'fecha_pago');

        if (hasAnyFile) {
          if (!fac || !fec) {
            __warnMissing(
              'Falta completar Factura',
              `Fila ${i + 1}: tienes archivos adjuntos de factura. Completa "Factura" y "Fecha de Pago" en la fila (o agrega cuotas) antes de guardar.`,
              () => __focusFacturaFecha(i, !fac ? 'factura' : 'fecha_pago')
            );
            return false;
          }
        }

        if (requierePagoDetallado && !fac && !fec) {
          if (window.Swal) {
            Swal.fire({
              icon: 'warning',
              title: 'Falta información de pago',
              html: `Fila ${i + 1}: Tipo de Pago es <strong>"${tipoPagoSel}"</strong> pero no hay datos de pago.<br><br>Opciones:<ol class="text-start mt-2 mb-0"><li>Agrega cuotas haciendo clic en <b>"+ Agregar Cuota"</b> y completa sus datos</li><li>O completa los campos <b>"Factura"</b> y <b>"Fecha Pago"</b> directamente en la fila</li><li>O cambia el Tipo de Pago si corresponde</li></ol>`,
              confirmButtonText: 'Entendido',
              confirmButtonColor: '#f59e0b'
            });
          } else {
            alert(`Fila ${i + 1}: Para Tipo de Pago "${tipoPagoSel}" debes agregar cuotas o completar Factura y Fecha Pago.`);
          }
          return false;
        }
      }
    }
    return true;
  }

  function __autoSaveHasFacturaFecha(items) {
    const tipoPagoSel = (tipoPagoTopEl?.value || '').toString().trim();
    const tipoPagoNorm = (tipoPagoSel || '').toString().toUpperCase().trim();
    const requierePagoDetallado = ['FINANCIADO', 'CREDITO', 'CARGO EN CUENTA', 'SAFETY PAY', 'PAGO EFECTIVO'].includes(tipoPagoNorm);

    for (let i = 0; i < (items || []).length; i++) {
      const it = items[i] || {};
      const cuotas = Array.isArray(it.cuotas) ? it.cuotas : [];
      const rowFiles = (rowFacturasMap?.get(i) || []).filter(Boolean);
      const hasAnyFile = rowFiles.length > 0;

      if (cuotas.length > 0) {
        for (let ci = 0; ci < cuotas.length; ci++) {
          const c = cuotas[ci] || {};
          const fac = (c.factura || '').toString().trim();
          const fec = (c.fecha_pago || '').toString().trim();
          const cup = (c.cupon || '').toString().trim();
          const ven = (c.fecha_vencimiento || '').toString().trim();
          const imp = (c.importe || '').toString().trim();
          const cuotaFile = (() => {
            try {
              const k = getCuotaFileMapKey(i, c);
              return cuotaFacturaFileMap.get(k) || null;
            } catch (_) {
              return null;
            }
          })();

          const tieneArchivoCuota = !!cuotaFile;
          const fileKind = cuotaFile ? getFileKind(cuotaFile) : '';
          const esFactura = fileKind === 'FACTURA';
          const esConvenio = fileKind === 'CONVENIO';

          if (esFactura && (!fac || !fec)) return false;
          if ((esConvenio || requierePagoDetallado) && (!cup || !ven || !imp)) return false;
          if (tieneArchivoCuota && !esFactura && !esConvenio && (!fac || !fec)) return false;
        }
      } else {
        const fac = (it.factura || '').toString().trim();
        const fec = (it.fecha_pago || '').toString().trim();
        if (hasAnyFile && (!fac || !fec)) return false;
        if (requierePagoDetallado && !fac && !fec) return false;
      }
    }
    return true;
  }

  // Guardado manual (btnSave) - UN SOLO HANDLER + GUARD CLAUSE
  btnSave?.addEventListener('click', async (e) => {
    try { e.preventDefault(); } catch (_) {}
    try { e.stopPropagation(); } catch (_) {}
    if (isSaving) return; // evita clics repetidos
    isSaving = true;
    try {
      if (!__validateBeforeSave()) {
        isSaving = false;
        if (btnSave) btnSave.disabled = (extractedItems || []).length === 0;
        return;
      }
      if (btnSave) btnSave.disabled = true;

      const tipoDocSel = (tipoDocTopEl?.value || '').toString().trim();
      const tipoVigenciaSeleccionada = resolveTipoVigenciaForSave(extractedItems);
      const aseguradaTopSave = (aseguradaTopEl?.value || '').trim();
      syncAseguradaTopToItems(extractedItems);
      syncMotivoTopToItems(extractedItems);
      const selected = Object.assign({}, (window.selectedCliente || {}), {
        subagente: (document.getElementById('subAgenteTop')?.value ||
                    document.getElementById('subAgente')?.value ||
                    (window.selectedCliente || {}).subagente || ''),
        asegurada: aseguradaTopSave,
        motivo: (motivoTopEl?.value || '').trim(),
        // ramos_producto: (ramoProductoTopEl?.value || '').trim(), // REMOVED
        tipo_doc: (tipoDocTopEl?.value || '').trim() || ((window.selectedCliente || {}).tipo_doc || (window.selectedCliente || {}).tipo_documento || ''),
        // NUEVO: ejecutivo desde el select superior
        ejecutivo: (ejecutivoTopEl?.value || '').trim(),
        // NUEVO: campos endosatario y tipo vigencia
        endosatario: (endosatarioTopEl?.value || '').trim(),
        tipo_vigencia: tipoVigenciaSeleccionada,
        pdf_filename: lastUploadedFilename
      });

      // Asegurar 'asegurado' y limpiar 'ramo' si no coincide con abbrs; forzar ramos_producto desde el bloque superior si existe
      const abbrs = (window.ramosAbbrs || []).map(s => (s || '').trim());
      const nroOpTopSave = (nroOperacionTopEl?.value || '').trim(); // NUEVO: leer valor al guardar

      const isNETEO = isNeteoTipoDoc(tipoDocSel || '');
      const itemsForAuto = (extractedItems || []).map(it => {
        const copy = { ...it };
        if (copy.colectivo_asegurado && !copy.asegurado) {
          copy.asegurado = copy.colectivo_asegurado;
        }
        if (!copy.ultimo_dia_pago && copy.fecha_pago) {
          copy.ultimo_dia_pago = copy.fecha_pago;
        }
        const r = (copy.ramo || '').trim();
        if (r && !abbrs.includes(r)) {
          copy.ramo = '';
        }
        if (nroOpTopSave) {
          copy.nro = nroOpTopSave;
        }
        const isSinPrima = isNETEO || isNeteoOrSinPrima(copy);
        if (isSinPrima) {
          copy.estado = 'SIN PRIMA';
          copy.forma_pago = 'SIN PRIMA';
          copy.prima_neta = 0;
          copy.prima_comercial = 0;
          copy.prima_comercial_igv = 0;
          copy.prima_total = 0;
          copy.monto = 0;
          copy.comision_compania_importe = 0;
          copy.comision_subagente_importe = 0;
          copy.factura = '';
          copy.fecha_pago = '';
          copy.fecha_factura = '';
          copy.ultimo_dia_pago = '';
          copy.cuotas = [];
        }
        return normalizeFinancialSigns(copy);
      });

      // NUEVO: Log para verificar lo que se envía
      console.log('[save:manual] sending selected:', selected);

      // PREPARAR FORMDATA (para incluir archivos anexos)
      const formData = new FormData();
      formData.append('json_data', JSON.stringify({ items: itemsForAuto, selected }));

      // Usar allAnexos (acumulados) en lugar de anexosFilesEl.files
      if (allAnexos && allAnexos.length > 0) {
        allAnexos.forEach(file => {
          formData.append('anexos', file);
        });
      }
      const anySinPrima = isNETEO || itemsForAuto.some(it => isNeteoOrSinPrima(it));
      if (!anySinPrima) {
        const cuotaFileKeys = new Set(
          Array.from(cuotaFacturaFileMap.values()).map(file => keyForFile(file))
        );
        const hasRowFacturas = rowFacturasMap && rowFacturasMap.size > 0;
        if (hasRowFacturas) {
          Array.from(rowFacturasMap.entries()).forEach(([i, files]) => {
            (files || []).forEach(file => {
              if (!cuotaFileKeys.has(keyForFile(file))) {
                formData.append(`facturas_${i}`, file);
              }
            });
          });
        }
        if (cuotaFacturaFileMap && cuotaFacturaFileMap.size > 0) {
          (extractedItems || []).forEach((it, rowIdx) => {
            const cuotas = Array.isArray(it?.cuotas) ? it.cuotas : [];
            cuotas.forEach((c, ci) => {
              const k = getCuotaFileMapKey(rowIdx, c);
              const file = cuotaFacturaFileMap.get(k);
              if (!file) return;
              formData.append(`facturas_cuota_${rowIdx}_${ci}`, file);
            });
          });
        } else {
          if (allFacturas && allFacturas.length > 0) {
            allFacturas.forEach(file => {
              formData.append('facturas', file);
            });
          }
        }
      }

      const r = await fetch('/polizas/save', {
        method: 'POST',
        body: formData
      });

      const ct = (r.headers.get('content-type') || '').toLowerCase();
      const raw = await r.text();
      let payload;
      try { payload = JSON.parse(raw); } catch (e) { payload = { rawText: raw }; }

      console.log('[save:manual] status:', r.status, 'payload:', payload);

      if (!r.ok || !payload?.ok) {
        const msg = (payload?.errors && Array.isArray(payload.errors) && payload.errors.join('; '))
          || payload?.error
          || payload?.rawText
          || 'Error al guardar pólizas.';
        if (window.Swal) Swal.fire({ icon: 'error', title: 'No se guardó', text: msg });
        else alert(msg);
        return;
      }

      if (window.Swal) Swal.fire({ icon: 'success', title: 'Guardado', text: `Se insertaron ${payload.count} póliza(s).` });
      if (hint) hint.textContent = `Guardado manual: ${payload.count}.`;
      resetAddPolizaView();
    } catch (err) {
      console.error('[save:manual] error:', err);
      if (window.Swal) Swal.fire({ icon: 'error', title: 'Error de red', text: String(err) });
      else alert('No se pudo conectar con el servidor (/polizas/save).');
    } finally {
      isSaving = false;
      if (btnSave) btnSave.disabled = (extractedItems || []).length === 0;
    }
  });

  // Sincronizar cambios del bloque superior
  issuerEl?.addEventListener('change', () => {
    const text = issuerEl?.options?.[issuerEl.selectedIndex]?.text || (issuerEl?.value || '');
    extractedItems = (extractedItems || []).map(it => ({ ...it, cia: text }));
    render(extractedItems);
  });

  function __sanitizeItemsForSinPrima(items) {
    if (!Array.isArray(items)) return items;
    return items.map(it => {
      if (!isNeteoOrSinPrima(it)) return it;
      return {
        ...it,
        estado: 'SIN PRIMA',
        forma_pago: 'SIN PRIMA',
        prima_neta: 0,
        prima_comercial: 0,
        prima_comercial_igv: 0,
        prima_total: 0,
        monto: 0,
        comision_compania_importe: 0,
        comision_subagente_importe: 0,
        factura: '',
        fecha_pago: '',
        fecha_factura: '',
        ultimo_dia_pago: '',
        cuotas: []
      };
    });
  }

  tipoPagoTopEl?.addEventListener('change', () => {
    const val = (tipoPagoTopEl?.value || '').trim();
    extractedItems = (extractedItems || []).map(it => ({ ...it, forma_pago: val }));
    if (String(val || '').trim().toUpperCase() === 'SIN PRIMA') {
      extractedItems = __sanitizeItemsForSinPrima(extractedItems);
      if (typeof rowFacturasMap !== 'undefined' && rowFacturasMap) rowFacturasMap.clear();
      if (typeof cuotaFacturaFileMap !== 'undefined' && cuotaFacturaFileMap) cuotaFacturaFileMap.clear();
      if (typeof allFacturas !== 'undefined') allFacturas = [];
    }
    render(extractedItems);
    if (btnSave) {
      btnSave.disabled = (extractedItems || []).length === 0;
    }
  });

  estadoTopEl?.addEventListener('change', () => {
    const val = (estadoTopEl?.value || '').trim();
    extractedItems = (extractedItems || []).map(it => ({ ...it, estado: val }));
    if (String(val || '').trim().toUpperCase() === 'SIN PRIMA') {
      extractedItems = __sanitizeItemsForSinPrima(extractedItems);
      if (typeof rowFacturasMap !== 'undefined' && rowFacturasMap) rowFacturasMap.clear();
      if (typeof cuotaFacturaFileMap !== 'undefined' && cuotaFacturaFileMap) cuotaFacturaFileMap.clear();
      if (typeof allFacturas !== 'undefined') allFacturas = [];
    }
    render(extractedItems);
  });

  tipoDocTopEl?.addEventListener('change', () => {
    const valRaw = (tipoDocTopEl?.value || '');
    if (isNeteoTipoDoc(valRaw)) {
      if (tipoPagoTopEl) {
        tipoPagoTopEl.value = 'SIN PRIMA';
        tipoPagoTopEl.dispatchEvent(new Event('change'));
      }
      if (estadoTopEl) {
        estadoTopEl.value = 'SIN PRIMA';
        estadoTopEl.dispatchEvent(new Event('change'));
      } else {
        extractedItems = (extractedItems || []).map(it => ({ ...it, estado: 'SIN PRIMA' }));
      }
      extractedItems = __sanitizeItemsForSinPrima(extractedItems || []);
      render(extractedItems);
    } else {
      if (tipoPagoTopEl) {
        tipoPagoTopEl.value = '';
        tipoPagoTopEl.dispatchEvent(new Event('change'));
      }
      if (estadoTopEl) {
        estadoTopEl.value = '';
        if (estadoTopEl.value !== '') {
          estadoTopEl.selectedIndex = 0;
        }
        estadoTopEl.dispatchEvent(new Event('change'));
      } else {
        extractedItems = (extractedItems || []).map(it => {
          const copy = { ...it };
          delete copy.estado;
          return copy;
        });
        render(extractedItems);
      }
    }
    if ((extractedItems || []).length) {
      extractedItems = (extractedItems || []).map(it => normalizeFinancialSigns({ ...it }));
      render(extractedItems);
      if (impComCompaniaEl) impComCompaniaEl.value = sumCommission(extractedItems);
    }
    if (btnSave) {
      btnSave.disabled = (extractedItems || []).length === 0;
    }
  });

  /* REMOVED: ramoProductoTopEl listener
  ramoProductoTopEl?.addEventListener('input', () => {
    const val = (ramoProductoTopEl?.value || '').trim();
    if (!val) return;
    extractedItems = (extractedItems || []).map(it => {
      if (!it.ramos_producto || it.ramos_producto.trim() === '') {
        return { ...it, ramos_producto: val };
      }
      return it;
    });
    render(extractedItems);
    scheduleAutoSave();
  });
  */

  // NUEVO: Anexos (acumulativo)
  function renderAnexosList() {
    if (!anexosListEl) return;
    if (allAnexos.length === 0) {
      anexosListEl.innerHTML = '<span class="text-muted">Sin anexos seleccionados.</span>';
      return;
    }
    let html = '<ul class="list-unstyled mb-0">';
    allAnexos.forEach((file, idx) => {
      html += `
        <li class="d-flex justify-content-between align-items-center mb-1">
          <span class="text-truncate me-2" style="max-width: 200px;" title="${file.name}">
            <i class="bi bi-paperclip me-1"></i>${file.name}
          </span>
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-sm btn-outline-secondary p-0 px-2 btn-view-anexo" data-index="${idx}" title="Ver">
              <i class="bi bi-eye"></i>
            </button>
          <button type="button" class="btn btn-sm btn-link text-danger p-0 border-0 btn-remove-anexo" data-index="${idx}">
            <i class="bi bi-x-circle"></i>
          </button>
          </div>
        </li>
      `;
    });
    html += '</ul>';
    anexosListEl.innerHTML = html;

    // Listener para eliminar
    anexosListEl.querySelectorAll('.btn-remove-anexo').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = Number(e.currentTarget.dataset.index);
        if (Number.isFinite(idx)) {
          allAnexos.splice(idx, 1);
          renderAnexosList();
        }
      });
    });
    // Listener para ver
    anexosListEl.querySelectorAll('.btn-view-anexo').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = Number(e.currentTarget.dataset.index);
        const file = Number.isFinite(idx) ? allAnexos[idx] : null;
        if (!file) return;
        try {
          const url = URL.createObjectURL(file);
          const titleEl = document.getElementById('pdfModalLabel');
          if (titleEl) titleEl.textContent = `Anexo: ${file.name}`;
          if (typeof window.openPdfInModal === 'function') {
            window.openPdfInModal(url);
          } else {
            window.open(url, '_blank', 'noopener');
          }
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
        } catch (err) {
          console.error('preview anexo error', err);
          alert('No se pudo abrir el anexo para vista previa.');
        }
      });
    });
  }

  function renderFacturasList() {
    if (!facturasListEl) return;
    if (allFacturas.length === 0) {
      facturasListEl.innerHTML = '<span class="text-muted">Sin facturas seleccionadas.</span>';
      return;
    }
    let html = '<ul class="list-unstyled mb-0">';
    allFacturas.forEach((file, idx) => {
      const meta = facturaMetaMap.get(keyForFile(file));
      const metaText = meta ? `<small class="text-muted ms-2">(Factura: ${meta.factura || '—'}; Pago: ${meta.fecha_pago || '—'})</small>` : '';
      html += `
        <li class="d-flex justify-content-between align-items-center mb-1">
          <span class="text-truncate me-2" style="max-width: 200px;" title="${file.name}">
            <i class="bi bi-receipt me-1"></i>${file.name}${metaText}
          </span>
          <div class="d-flex align-items-center gap-2">
            <button type="button" class="btn btn-sm btn-outline-secondary p-0 px-2 btn-view-factura" data-index="${idx}" title="Ver">
              <i class="bi bi-eye"></i>
            </button>
            <button type="button" class="btn btn-sm btn-link text-danger p-0 border-0 btn-remove-factura" data-index="${idx}">
              <i class="bi bi-x-circle"></i>
            </button>
          </div>
        </li>
      `;
    });
    html += '</ul>';
    facturasListEl.innerHTML = html;
    facturasListEl.querySelectorAll('.btn-remove-factura').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = Number(e.currentTarget.dataset.index);
        if (Number.isFinite(idx)) {
          allFacturas.splice(idx, 1);
          renderFacturasList();
        }
      });
    });
    facturasListEl.querySelectorAll('.btn-view-factura').forEach(btn => {
      btn.addEventListener('click', (e) => {
        const idx = Number(e.currentTarget.dataset.index);
        const file = Number.isFinite(idx) ? allFacturas[idx] : null;
        if (!file) return;
        try {
          const url = URL.createObjectURL(file);
          const titleEl = document.getElementById('pdfModalLabel');
          if (titleEl) titleEl.textContent = `Factura: ${file.name}`;
          if (typeof window.openPdfInModal === 'function') {
            window.openPdfInModal(url);
          } else {
            window.open(url, '_blank', 'noopener');
          }
          setTimeout(() => { try { URL.revokeObjectURL(url); } catch (_) {} }, 10000);
        } catch (err) {
          console.error('preview factura error', err);
          alert('No se pudo abrir la factura para vista previa.');
        }
      });
    });
  }

  // Cargar aseguradoras si no existe select global y refrescar selects por fila
  (async () => {
    await ensureIssuerOptionsLoaded();
    const opts = getIssuerOptions();
    if (opts && opts.length) {
      Array.from(document.querySelectorAll('.issuer-row')).forEach(sel => {
        const current = (sel.value || '').trim();
        const html = ['<option value="">Selecciona...</option>'].concat(
          opts.map(o => `<option value="${o.value}" ${o.value === current ? 'selected' : ''}>${o.text}</option>`)
        ).join('');
        sel.innerHTML = html;
      });
    }
  })();

  anexosFilesEl?.addEventListener('change', () => {
    if (!anexosFilesEl.files || anexosFilesEl.files.length === 0) return;
    
    // Acumular archivos
    Array.from(anexosFilesEl.files).forEach(file => {
      // Evitar duplicados por nombre y tamaño (básico)
      const exists = allAnexos.some(f => f.name === file.name && f.size === file.size);
      if (!exists) {
        allAnexos.push(file);
      }
    });

    // Limpiar input para permitir seleccionar el mismo archivo de nuevo si se borró
    anexosFilesEl.value = '';
    renderAnexosList();
  });

  // Aux: almacenar metadatos extraídos por archivo
  const facturaMetaMap = new Map(); // key(file) -> { factura, fecha_pago, provider }
  function keyForFile(f) { return `${f.name}:${f.size}:${f.lastModified}`; }
  function getFileKind(file) {
    if (!file) return '';
    const meta = facturaMetaMap.get(keyForFile(file));
    return (meta && meta.kind) ? String(meta.kind) : '';
  }
  function isFacturaFile(file) {
    return getFileKind(file) === 'FACTURA';
  }
  function setCellValue(index, field, value) {
    if (!Number.isFinite(index) || !field) return;
    if (!extractedItems[index]) return;
    extractedItems[index][field] = value;
    const td = getTd(index, field);
    if (td) td.textContent = value || '';
  }
  function normalizeFacturaMeta(d) {
      const cuotas = Array.isArray(d.cuotas) ? d.cuotas : [];
      const factura = d.factura || '';
      const fecha_pago = d.fecha_pago || d.fecha_vencimiento || '';
      const kind = (cuotas && cuotas.length > 0 && !factura && !fecha_pago) ? 'CONVENIO' : ((factura || fecha_pago) ? 'FACTURA' : '');
      return {
        kind,
        factura,
        fecha_pago,
        fecha_vencimiento: d.fecha_vencimiento || '',
        cuotas
      };
  }
  async function extractFacturaMetaFromFile(file) {
    try {
      const fd = new FormData();
      fd.append('file', file);
      const r = await fetch('/cuotas/extract', { method: 'POST', body: fd, credentials: 'same-origin' });
      const payload = await r.json().catch(() => ({}));
      if (!r.ok || (payload && payload.ok === false)) {
        const msg = (payload && (payload.error || (Array.isArray(payload.errors) ? payload.errors.join('; ') : ''))) || 'No se pudo extraer datos del PDF.';
        if (window.Swal) Swal.fire({ icon: 'error', title: 'Extracción fallida', text: msg });
        return { kind: '', factura: '', fecha_pago: '' };
      }
      const d = (payload && payload.data) ? payload.data : {};
      return normalizeFacturaMeta(d);
    } catch (_) {
      return { kind: '', factura: '', fecha_pago: '' };
    }
  }
  function mergeExtractedCuotas(index, meta) {
    if (!Number.isFinite(index) || !meta || !extractedItems[index]) return;
    if (!Array.isArray(meta.cuotas) || meta.cuotas.length === 0) return;
    const existing = Array.isArray(extractedItems[index].cuotas) ? extractedItems[index].cuotas : [];
    const existingHasCupon = existing.some(c => ((c?.cupon || '').toString().trim() !== ''));

    const mappedMeta = meta.cuotas.map(c => ({
      numero_cuota: (c && (c.numero_cuota ?? c.numero)) ?? null,
      cupon: (c && c.cupon) ? String(c.cupon) : '',
      fecha_vencimiento: (c && c.fecha_vencimiento) ? String(c.fecha_vencimiento) : '',
      importe: (c && c.importe) ? String(c.importe) : '',
      factura: (c && c.factura) ? String(c.factura) : '',
      fecha_pago: (c && c.fecha_pago) ? String(c.fecha_pago) : '',
      moneda: (c && c.moneda) ? String(c.moneda) : (extractedItems[index].moneda || 'S/')
    }));

    if (!existingHasCupon || existing.length === 0) {
      extractedItems[index].cuotas = mappedMeta.map(c => ({
        cupon: c.cupon || '',
        fecha_vencimiento: c.fecha_vencimiento || '',
        importe: c.importe || '',
        factura: c.factura || '',
        fecha_pago: c.fecha_pago || '',
        moneda: c.moneda || extractedItems[index].moneda || 'S/',
        numero_cuota: c.numero_cuota ?? null
      }));
    } else {
      const metaByCupon = new Map();
      const metaByNumero = new Map();
      mappedMeta.forEach(c => {
        const cuponKey = (c.cupon || '').trim();
        if (cuponKey && !metaByCupon.has(cuponKey)) metaByCupon.set(cuponKey, c);
        const n = c.numero_cuota;
        if (Number.isFinite(Number(n)) && !metaByNumero.has(Number(n))) metaByNumero.set(Number(n), c);
      });

      extractedItems[index].cuotas = existing.map(c0 => {
        const cur = { ...(c0 || {}) };
        const curCupon = (cur.cupon || '').toString().trim();
        const curNumeroRaw = cur.numero_cuota ?? cur.numero ?? null;
        const curNumero = Number.isFinite(Number(curNumeroRaw)) ? Number(curNumeroRaw) : null;
        const found = (curCupon && metaByCupon.get(curCupon)) || (curNumero !== null ? metaByNumero.get(curNumero) : null);
        if (!found) return cur;

        if (!curCupon && found.cupon) cur.cupon = found.cupon;
        if (!cur.fecha_vencimiento && found.fecha_vencimiento) cur.fecha_vencimiento = found.fecha_vencimiento;
        if (!cur.importe && found.importe) cur.importe = found.importe;
        if (!cur.moneda && found.moneda) cur.moneda = found.moneda;
        if (!cur.factura && found.factura) cur.factura = found.factura;
        if (!cur.fecha_pago && found.fecha_pago) cur.fecha_pago = found.fecha_pago;
        if (cur.numero_cuota == null && found.numero_cuota != null) cur.numero_cuota = found.numero_cuota;
        return cur;
      });
    }

    ensureCuotasKeys(extractedItems[index].cuotas);
    sortCuotasInPlaceForRow(index);

    if (!extractedItems[index].factura && extractedItems[index].cuotas[0]) {
      extractedItems[index].factura = extractedItems[index].cuotas[0].factura || '';
      extractedItems[index].fecha_pago = extractedItems[index].cuotas[0].fecha_pago || '';
      extractedItems[index].fecha_vencimiento = extractedItems[index].cuotas[0].fecha_vencimiento || extractedItems[index].fecha_vencimiento || '';
    }
    refreshCuotasUI(index);
  }
  function applyFacturaMeta(meta) {
    if (!meta) return;
    if (!extractedItems || extractedItems.length === 0) return;
    
    // Si hay varias filas: intentar por coincidencia de recibo/factura; si no, aplicar al primer hueco libre
    let idx = extractedItems.findIndex(it => {
      const rec = (it.recibo || '').toString().trim();
      const fac = (it.factura || '').toString().trim();
      return (meta.factura && (rec === meta.factura || fac === meta.factura));
    });
    
    if (idx < 0) {
      // Si no hay coincidencia, buscar la primera fila sin cuotas o la primera fila
      const emptyIdx = extractedItems.findIndex(it => !it.cuotas || it.cuotas.length === 0);
      idx = emptyIdx >= 0 ? emptyIdx : 0;
    }

    if (Array.isArray(meta.cuotas) && meta.cuotas.length > 0) {
      mergeExtractedCuotas(idx, meta);
      return;
    }

    if (extractedItems[idx] && (!extractedItems[idx].cuotas || extractedItems[idx].cuotas.length === 0)) {
      extractedItems[idx].factura = meta.factura || '';
      extractedItems[idx].fecha_pago = meta.fecha_pago || '';
      if (meta.fecha_vencimiento && !extractedItems[idx].fecha_vencimiento) {
        extractedItems[idx].fecha_vencimiento = meta.fecha_vencimiento;
      }
      updateRowFilesUI(idx);
      return;
    }

    if (!extractedItems[idx].cuotas) extractedItems[idx].cuotas = [];
    const exists = extractedItems[idx].cuotas.some(c => c.factura === meta.factura);
    if (!exists) {
      extractedItems[idx].cuotas.push({
        factura: meta.factura || '',
        fecha_pago: meta.fecha_pago || '',
        fecha_vencimiento: meta.fecha_vencimiento || '',
        importe: '',
        moneda: extractedItems[idx].moneda || 'S/'
      });
      refreshCuotasUI(idx);
    }
  }
  facturasFilesEl?.addEventListener('change', async () => {
    if (!facturasFilesEl.files || facturasFilesEl.files.length === 0) return;
    const files = Array.from(facturasFilesEl.files);
    for (const file of files) {
      const exists = allFacturas.some(f => f.name === file.name && f.size === file.size);
      if (!exists) {
        allFacturas.push(file);
        // Intentar extraer factura y fecha de pago de cada archivo
        const meta = await extractFacturaMetaFromFile(file);
        facturaMetaMap.set(keyForFile(file), meta);
        applyFacturaMeta(meta);
      }
    }
    facturasFilesEl.value = '';
    renderFacturasList();
  });

  // NUEVO: función para resetear tabla y campos superiores
  function resetAddPolizaView(keepTipoDoc = false) {
      extractedItems = [];
      if (tbody) tbody.innerHTML = '';
      if (btnSave) btnSave.disabled = true;
      if (hint) hint.textContent = 'Sube un PDF para ver información.';
      if (impComCompaniaEl) impComCompaniaEl.value = '';
      if (pctComCompaniaEl) pctComCompaniaEl.value = '';
      if (pctComSubAgenteEl) pctComSubAgenteEl.value = '100';
      if (impComSubAgenteEl) impComSubAgenteEl.value = '';
      if (motivoTopEl) motivoTopEl.value = '';
      // if (ramoProductoTopEl) ramoProductoTopEl.value = '';
      if (tipoDocTopEl && !keepTipoDoc) tipoDocTopEl.value = '';
      if (issuerEl) issuerEl.value = '';
      if (anexosFilesEl) anexosFilesEl.value = '';
      allAnexos = [];
      if (typeof renderAnexosList === 'function') {
        renderAnexosList();
      } else if (anexosListEl) {
        anexosListEl.innerHTML = '';
      }
      if (facturasFilesEl) facturasFilesEl.value = '';
      allFacturas = [];
      rowFacturasMap = new Map();
      cuotaFacturaFileMap = new Map();
      if (typeof facturaMetaMap?.clear === 'function') facturaMetaMap.clear();
      if (typeof renderFacturasList === 'function') {
        renderFacturasList();
      } else if (facturasListEl) {
        facturasListEl.innerHTML = '';
      }
      if (aseguradaTopEl) {
        aseguradaTopEl.value = '';
        syncAseguradaTopLock(false);
      }
      if (nroOperacionTopEl) nroOperacionTopEl.value = '';
      if (endosatarioTopEl) endosatarioTopEl.value = '';
      if (tipoVigenciaTopEl) {
        tipoVigenciaTopEl.value = '';
        if (tipoVigenciaTopEl.selectedIndex !== 0) tipoVigenciaTopEl.selectedIndex = 0;
      }
      tipoVigenciaManualOverride = false;
      aseguradaTopDirty = false;
      motivoTopDirty = false;
      finVigenciaManualOverrides.clear();
      expandedRows.clear();
      if (tipoPagoTopEl) {
        tipoPagoTopEl.value = '';
        if (tipoPagoTopEl.selectedIndex !== 0) tipoPagoTopEl.selectedIndex = 0;
        tipoPagoTopEl.dispatchEvent(new Event('change'));
      }
      if (estadoTopEl) {
        estadoTopEl.value = '';
        if (estadoTopEl.selectedIndex !== 0) estadoTopEl.selectedIndex = 0;
        estadoTopEl.dispatchEvent(new Event('change'));
      }
      if (fileEl) fileEl.value = '';
      const pdfFrameEl = document.getElementById('pdfFrame');
      if (pdfFrameEl) pdfFrameEl.src = 'about:blank';
      if (typeof pdfModalInstance?.hide === 'function') pdfModalInstance.hide();
      if (pdfOpenNewTabEl) pdfOpenNewTabEl.href = 'about:blank';
      // Eliminar archivo temporal del servidor si existe
      if (lastUploadedFilename) {
        const tempName = lastUploadedFilename;
        lastUploadedFilename = null;
        fetch('/upload/temp/delete', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ filename: tempName })
        }).catch(() => {});
      } else {
        lastUploadedFilename = null;
      }
      render(extractedItems);
  }

  function resetFieldsAfterSave() {
    const rows = Array.from(tbody?.querySelectorAll('tr') || []);
    rows.forEach((tr, idx) => {
      if (extractedItems[idx]) {
        extractedItems[idx].cuotas = [];
      }
      refreshCuotasUI(idx);
      rowFacturasMap.set(idx, []);
      Array.from(cuotaFacturaFileMap.keys()).forEach(k => {
        if (String(k).startsWith(`${idx}:`)) cuotaFacturaFileMap.delete(k);
      });
      updateRowFilesUI(idx);
    });
    allFacturas = [];
    if (facturasFilesEl) facturasFilesEl.value = '';
    if (typeof renderFacturasList === 'function') {
      renderFacturasList();
    } else if (facturasListEl) {
      facturasListEl.innerHTML = '';
    }
    if (btnSave) btnSave.disabled = extractedItems.length === 0;
  }

  // NUEVO: ejecutar el reset al cargar la página y al mostrar (bfcache)
  let __resetInvoked = false;
  async function __resetOnce() {
    if (__resetInvoked) return;
    __resetInvoked = true;
    try { await ensureIssuerOptionsLoaded(); } catch (e) {}
    resetAddPolizaView();
  }
  document.addEventListener('DOMContentLoaded', __resetOnce);
  window.addEventListener('pageshow', () => { __resetOnce(); });





  // Autoguardado
  function scheduleAutoSave() {
    if (!AUTO_SAVE_ENABLED) return;
    clearTimeout(autoSaveTimer);
    autoSaveTimer = setTimeout(async () => {
      const tipoDocSel = (tipoDocTopEl?.value || '').toString().trim();
      const tipoPagoSel = (tipoPagoTopEl?.value || '').toString().trim();
      if (!tipoDocSel || !tipoPagoSel) return;
      if (!__autoSaveHasFacturaFecha(extractedItems)) return;
      const aseguradaTopSave = (aseguradaTopEl?.value || '').trim();
      syncAseguradaTopToItems(extractedItems);
      syncMotivoTopToItems(extractedItems);
      const selected = Object.assign({}, (window.selectedCliente || {}), {
        subagente: (document.getElementById('subAgenteTop')?.value ||
                    document.getElementById('subAgente')?.value ||
                    (window.selectedCliente || {}).subagente || ''),
        asegurada: aseguradaTopSave,
        pdf_filename: lastUploadedFilename
      });
      try {
        const r = await fetch('/polizas/save', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ items: extractedItems, selected })
        });

        const ct = (r.headers.get('content-type') || '').toLowerCase();
        const raw = await r.text();
        let payload;
        try { payload = JSON.parse(raw); } catch (e) { payload = { rawText: raw }; }

        console.log('[save] status:', r.status, 'payload:', payload);

        if (!r.ok || !payload?.ok) {
          const msg = (payload?.errors && Array.isArray(payload.errors) && payload.errors.join('; '))
            || payload?.error
            || payload?.rawText
            || 'Error al guardar pólizas.';
          if (hint) hint.textContent = `Error al guardar: ${msg}`;
          if (window.Swal) Swal.fire({ icon: 'error', title: 'No se guardó', text: msg });
          return;
        }

        if (hint) hint.textContent = `Cambios guardados automáticamente (${payload.count}).`;
      } catch (err) {
        console.error('[autosave] error:', err);
        if (window.Swal) Swal.fire({ icon: 'error', title: 'Error de red', text: String(err) });
      }
    }, 800);
  }

  async function loadAllProducts() {
     if (productsCache) return productsCache;
     try {
       const res = await fetch('/api/maestros/productos?per_page=all');
       const json = await res.json();
       productsCache = (json && json.rows) ? json.rows : (Array.isArray(json) ? json : []);
       return productsCache;
     } catch (e) {
       console.error('loadAllProducts error', e);
       productsCache = [];
       return productsCache;
     }
  }

  function getProductsForRamoSync(products, ramo) {
     if (!ramo) return [];
     const needle = (ramo || '').toString().trim().toLowerCase();
     return (products || []).filter(p => {
       const rn = (p.ramo_nombre || p.ramo || '').toString().trim().toLowerCase();
       const pn = (p.nombre || '').toString().trim().toLowerCase();
       return rn === needle || rn.includes(needle) || pn.includes(needle);
     });
   }

   async function populateProductsForRamo(index, ramo) {
     const td = getTd(index, 'ramos_producto');
     if (!td) return;

     // Preserve current value
     const currentVal = (extractedItems[index] && extractedItems[index].ramos_producto) ? extractedItems[index].ramos_producto : '';

     // If no ramo selected, restore editable cell
     if (!ramo || ramo.toString().trim() === '') {
       td.classList.add('editable');
       td.setAttribute('contenteditable', 'true');
       td.innerText = currentVal || '';
       return;
     }

     try {
       const products = await loadAllProducts();
       const matches = getProductsForRamoSync(products, ramo);
       if (!matches || matches.length === 0) {
         // No hay productos: dejar editable
         td.classList.add('editable');
         td.setAttribute('contenteditable', 'true');
         td.innerText = currentVal || '';
         return;
       }

       // Ordenar productos alfabéticamente
       matches.sort((a, b) => (a.nombre || '').localeCompare(b.nombre || ''));

       // Construir select de productos
       const sel = document.createElement('select');
       sel.className = 'form-select form-select-sm producto-select';
       sel.dataset.index = index;

       const emptyOpt = document.createElement('option');
       emptyOpt.value = '';
       emptyOpt.textContent = 'Selecciona producto...';
       sel.appendChild(emptyOpt);

       matches.forEach(p => {
         const opt = document.createElement('option');
         opt.value = p.nombre || p.id || '';
         opt.textContent = p.nombre || p.id || '';
         // Si el valor actual coincide, marcarlo
         if ((currentVal || '').toString().trim() !== '' && (p.nombre || '').toString().trim() === (currentVal || '').toString().trim()) {
           opt.selected = true;
         }
         sel.appendChild(opt);
       });

       // Autoselección: si no hay valor actual y solo existe un producto para el ramo
       if (!currentVal || currentVal.toString().trim() === '') {
         if (matches.length === 1) {
           sel.value = matches[0].nombre || matches[0].id || '';
           // Reflejar en el modelo y disparar guardado
           if (extractedItems && extractedItems[index]) {
             const txt = matches[0].nombre || matches[0].id || '';
             extractedItems[index].ramos_producto = txt;
           }
           fetchCommissionPct(index);
           scheduleAutoSave();
         }
       } else {
         // Fallback: si hay valor actual pero no marcó nada por igualdad exacta,
         // intentar seleccionar por coincidencia flexible (case-insensitive, incluye).
         const cur = currentVal.toString().trim().toLowerCase();
         const opts = Array.from(sel.options);
         let picked = null;
         // 1) Igualdad insensible a mayúsculas
         picked = opts.find(o => (o.textContent || '').toString().trim().toLowerCase() === cur);
         // 2) Contiene palabra clave (ej. "salud", "pensión") en el texto del option
         if (!picked && cur) {
           picked = opts.find(o => (o.textContent || '').toString().trim().toLowerCase().includes(cur));
         }
         // 3) Heurística para "Salud" o "Pensión"
         if (!picked && (cur === 'salud' || cur === 'salúd')) {
           picked = opts.find(o => (o.textContent || '').toString().trim().toLowerCase().includes('salud'));
         } else if (!picked && cur.startsWith('pens')) {
           picked = opts.find(o => (o.textContent || '').toString().trim().toLowerCase().includes('pens'));
         }
         if (picked && picked.value !== '') {
           sel.value = picked.value;
           if (extractedItems && extractedItems[index]) {
             const txt = picked.textContent || picked.value || '';
             extractedItems[index].ramos_producto = txt;
           }
           fetchCommissionPct(index);
           scheduleAutoSave();
         }
       }

       // Reemplazar el contenido de la celda
       td.classList.remove('editable');
       td.removeAttribute('contenteditable');
       td.innerHTML = '';
       td.appendChild(sel);
     } catch (e) {
       console.error('populateProductsForRamo error', e);
       td.classList.add('editable');
       td.setAttribute('contenteditable', 'true');
       td.innerText = currentVal || '';
     }
   }

  // Inicializar selects de productos inmediatamente después de renderizar
  const _orig_render = render;
  // No sobrescribimos render; simplemente después de cada render llamamos a poblar selects
  (function(){
    const originalRender = render;
    render = function(items) {
      originalRender(items);
      try {
        (items || []).forEach((it, idx) => {
          // Si hay ramo en la fila, intentar poblar productos
          const r = (it.ramo || '').toString().trim();
          if (r) populateProductsForRamo(idx, r).then(()=>{}).catch(()=>{});
        });
          } catch (e) { console.error('post-render populate products error', e); }
    };
  })();

  // ─── Modal de Comisiones ────────────────────────────────────────────────────
  (function initComisionesModal() {
    const btnVer       = document.getElementById('btnVerComisiones');
    const modalEl      = document.getElementById('modalComisiones');
    const tbodyEl      = document.getElementById('comModalTbody');
    const searchEl     = document.getElementById('comModalSearch');
    const infoEl       = document.getElementById('comModalInfo');

    if (!btnVer || !modalEl) return;

    let bsModal = null;
    let allRows  = [];   // caché de todas las filas
    let loaded   = false;

    function fmt(v) {
      if (v === null || v === undefined || v === '') return '<span class="text-muted">—</span>';
      const n = parseFloat(v);
      if (!isNaN(n)) return n.toFixed(2);
      return v;
    }

    function renderRows(rows) {
      if (!rows || rows.length === 0) {
        tbodyEl.innerHTML = '<tr><td colspan="15" class="text-center text-muted py-3">Sin resultados</td></tr>';
        if (infoEl) infoEl.textContent = '0 registros';
        return;
      }
      const html = rows.map(c => `
        <tr>
          <td>${c.ramo_nombre  || ''}</td>
          <td>${c.ramo_abreviacion || ''}</td>
          <td>${c.producto     || ''}</td>
          <td>${c.producto_abrev || ''}</td>
          <td>${fmt(c.pos_eps)}</td>
          <td>${fmt(c.pos_vsr)}</td>
          <td>${fmt(c.pos_sr)}</td>
          <td>${fmt(c.pacifico)}</td>
          <td>${fmt(c.sanitas)}</td>
          <td>${fmt(c.protecta)}</td>
          <td>${fmt(c.mapfre)}</td>
          <td>${fmt(c.crecer)}</td>
          <td>${fmt(c.ohio_natural)}</td>
          <td>${fmt(c.grandia_eps)}</td>
          <td>${fmt(c.factor)}</td>
        </tr>`).join('');
      tbodyEl.innerHTML = html;
      if (infoEl) infoEl.textContent = `${rows.length} registro${rows.length !== 1 ? 's' : ''}`;
    }

    function filterRows(q) {
      if (!q) return allRows;
      const term = q.toLowerCase();
      return allRows.filter(c =>
        (c.ramo_nombre       || '').toLowerCase().includes(term) ||
        (c.ramo_abreviacion  || '').toLowerCase().includes(term) ||
        (c.producto          || '').toLowerCase().includes(term) ||
        (c.producto_abrev    || '').toLowerCase().includes(term)
      );
    }

    async function loadComisiones() {
      tbodyEl.innerHTML = '<tr><td colspan="15" class="text-center text-muted py-4"><span class="spinner-border spinner-border-sm me-2" role="status"></span>Cargando...</td></tr>';
      try {
        const resp = await fetch('/api/comisiones/list');
        const data = await resp.json();
        if (data.ok) {
          allRows = data.rows || [];
          renderRows(allRows);
          loaded = true;
        } else {
          tbodyEl.innerHTML = `<tr><td colspan="15" class="text-center text-danger py-3">Error: ${data.error || 'Error desconocido'}</td></tr>`;
        }
      } catch (e) {
        tbodyEl.innerHTML = `<tr><td colspan="15" class="text-center text-danger py-3">Error de red: ${e.message}</td></tr>`;
      }
    }

    btnVer.addEventListener('click', () => {
      if (!bsModal) {
        bsModal = new bootstrap.Modal(modalEl);
      }
      bsModal.show();
      if (!loaded) loadComisiones();
    });

    // Buscador en tiempo real
    if (searchEl) {
      searchEl.addEventListener('input', () => {
        renderRows(filterRows(searchEl.value.trim()));
      });
    }

    // Limpiar búsqueda al cerrar el modal
    modalEl.addEventListener('hidden.bs.modal', () => {
      if (searchEl) searchEl.value = '';
      if (allRows.length > 0) renderRows(allRows);
    });
  })();
  // ─── Fin Modal de Comisiones ────────────────────────────────────────────────

})();
