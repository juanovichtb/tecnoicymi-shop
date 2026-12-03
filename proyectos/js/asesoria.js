/* TECNOICYMI · Asesoría de equipos · Lógica del frontend (JavaScript nativo) */
(() => {
    'use strict';
  
    const BACKEND_URL = "https://script.google.com/macros/s/AKfycbxgQ-_5P4Dz45CiqJkbR1NEwK4sMBbMif-gg83-qXnZ0nnU0HG0ZAFphljXYhbdS9QcIQ/exec";
    const TIMEOUT_MS = 45000;
  
    /* Reglas condicionales basadas en identificadores estables */
    const AREA_TRIGGERS = ['universidad', 'programacion', 'diseno', 'edicion-video', 'ingenieria', 'otro-uso'];
    const MULTIPLE_QTY = ['dos-tres', 'cuatro-diez', 'mas-diez'];
  
    const $ = (sel, root = document) => root.querySelector(sel);
    const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  
    /* ---------- Menú móvil, año y FAQ ---------- */
    function initMenu() {
      const toggle = $('#menuToggle');
      const nav = $('#mainNav');
      if (!toggle || !nav) return;
      const setOpen = (open) => {
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
        nav.classList.toggle('is-open', open);
      };
      toggle.addEventListener('click', () => setOpen(toggle.getAttribute('aria-expanded') !== 'true'));
      nav.addEventListener('click', (e) => { if (e.target.closest('a')) setOpen(false); });
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && toggle.getAttribute('aria-expanded') === 'true') { setOpen(false); toggle.focus(); }
      });
      window.addEventListener('resize', () => { if (window.innerWidth > 760) setOpen(false); });
    }
  
    function initYear() {
      const el = $('#currentYear');
      if (el) el.textContent = String(new Date().getFullYear());
    }
  
    function initFaq() {
      $$('.faq-q').forEach((btn) => {
        btn.addEventListener('click', () => {
          const open = btn.getAttribute('aria-expanded') === 'true';
          btn.setAttribute('aria-expanded', String(!open));
          const panel = document.getElementById(btn.getAttribute('aria-controls'));
          if (panel) panel.hidden = open;
        });
      });
    }
  
    /* ---------- Formulario multipaso ---------- */
    function initForm() {
      const form = $('#asesoriaForm');
      if (!form) return;
  
      const els = {
        progressLabel: $('#progressLabel'), progressPercent: $('#progressPercent'),
        progressBar: $('#progressBar'), progressFill: $('#progressFill'),
        panelResumen: $('#panelResumen'), panelContacto: $('#panelContacto'),
        summaryList: $('#summaryList'), status: $('#formStatus'),
        prev: $('#btnPrev'), next: $('#btnNext'), submit: $('#btnSubmit'), submitText: $('#btnSubmitText'),
        success: $('#successPanel'), successId: $('#successId'), btnNew: $('#btnNew'),
        alcance: $('#grupoAlcance'), nombre: $('#nombre'), correo: $('#correo'),
        whatsapp: $('#whatsapp')
      };
  
      const steps = $$('.step', form).map((el) => ({
        id: el.dataset.step, el, multi: el.dataset.type === 'multi', label: el.dataset.label
      }));
      const stepById = Object.fromEntries(steps.map((s) => [s.id, s]));
  
      /* Grupos del resumen: cada uno edita uno o más pasos */
      const SUMMARY_GROUPS = [
        { title: 'Destinatario y tipo de equipo', steps: ['solicitante', 'tipoEquipo'],
          rows: [['Para quién', 'solicitante'], ['Tipo de equipo', 'tipoEquipo']] },
        { title: 'Cantidad', steps: ['cantidad'], rows: [['Equipos', 'cantidad']] },
        { title: 'Actividades', steps: ['uso'], rows: [['Uso', 'uso']] },
        { title: 'Área de estudio o trabajo', steps: ['area'], rows: [['Área', 'area']] },
        { title: 'Programas', steps: ['programas'], rows: [['Programas', 'programas'], ['Programa específico', 'programasDetalle']] },
        { title: 'Nivel de exigencia', steps: ['exigencia'], rows: [['Exigencia', 'exigencia']] },
        { title: 'Sistema operativo', steps: ['sistema'], rows: [['Sistema', 'sistema']] },
        { title: 'Presupuesto', steps: ['presupuesto'],
          rows: [['Presupuesto', 'presupuesto'], ['Corresponde a', 'alcancePresupuesto']] },
        { title: 'Urgencia', steps: ['urgencia'], rows: [['Cuándo', 'urgencia']] },
        { title: 'Condiciones de compra', steps: ['condiciones'], rows: [['Condiciones', 'condiciones']] },
        { title: 'Preferencias', steps: ['preferencias'],
          rows: [['Preferencias', 'preferencias'], ['Detalle', 'preferenciasDetalle']] }
      ];
  
      const state = { current: steps[0].id, editing: false, queue: [], pendingId: null, sending: false };
  
      /* ----- Lectura de valores ----- */
      const fieldInputs = (name) => $$(`[name="${name}"]`, form);
  
      function getValue(name) {
        const list = fieldInputs(name);
        if (!list.length) return '';
        const type = list[0].type;
        if (type === 'radio') { const c = list.find((i) => i.checked); return c ? c.value : ''; }
        if (type === 'checkbox') return list.filter((i) => i.checked).map((i) => i.value);
        return list[0].value.trim();
      }
  
      function getValues() {
        const v = {};
        steps.forEach((s) => { v[s.id] = getValue(s.id); });
        ['alcancePresupuesto', 'programasDetalle', 'preferenciasDetalle'].forEach((n) => { v[n] = getValue(n); });
        return v;
      }
  
      function optionLabel(name, value) {
        const input = fieldInputs(name).find((i) => i.value === value);
        const text = input && input.closest('.option') && $('.option-text', input.closest('.option'));
        return text ? text.textContent.trim() : value;
      }
  
      /* ----- Reglas condicionales ----- */
      function isStepActive(id, v) {
        if (id === 'area') return v.uso.some((x) => AREA_TRIGGERS.includes(x));
        return true;
      }
      const isAlcanceActive = (v) => MULTIPLE_QTY.includes(v.cantidad);
      const activeSteps = (v = getValues()) => steps.filter((s) => isStepActive(s.id, v));
  
      function clearField(name) {
        fieldInputs(name).forEach((i) => {
          if (i.type === 'radio' || i.type === 'checkbox') i.checked = false; else i.value = '';
        });
      }
  
      function clearError(id) {
        const p = document.getElementById('err-' + id);
        if (p) p.textContent = '';
        const s = stepById[id];
        if (s) s.el.classList.remove('has-error');
      }
  
      /* Aplica condiciones, limpia respuestas obsoletas y adapta opciones al tipo de equipo */
      function syncConditions() {
        const v = getValues();
        steps.forEach((s) => {
          if (!isStepActive(s.id, v)) { clearField(s.id); clearError(s.id); }
        });
        const showAlcance = isAlcanceActive(v);
        els.alcance.hidden = !showAlcance;
        if (!showAlcance) { clearField('alcancePresupuesto'); els.alcance.classList.remove('has-error'); $('#err-alcancePresupuesto').textContent = ''; }
        const hideLaptopOnly = v.tipoEquipo === 'escritorio';
        $$('[data-only="portatil"]', form).forEach((label) => {
          label.hidden = hideLaptopOnly;
          if (hideLaptopOnly) $('input', label).checked = false;
        });
      }
  
      /* ----- Selección múltiple con opciones excluyentes ----- */
      function handleExclusive(input) {
        if (input.type !== 'checkbox' || !input.checked) return;
        const siblings = fieldInputs(input.name);
        if (input.hasAttribute('data-exclusive')) {
          siblings.forEach((i) => { if (i !== input) i.checked = false; });
        } else {
          siblings.forEach((i) => { if (i.hasAttribute('data-exclusive')) i.checked = false; });
        }
      }
  
      /* ----- Navegación ----- */
      const buildFlow = () => [...activeSteps().map((s) => s.id), 'resumen', 'contacto'];
  
      function showPanel(id) {
        steps.forEach((s) => { s.el.hidden = s.id !== id; });
        els.panelResumen.hidden = id !== 'resumen';
        els.panelContacto.hidden = id !== 'contacto';
      }
  
      function updateProgress(flow, index) {
        const total = flow.length;
        const pct = Math.round(((index + 1) / total) * 100);
        els.progressLabel.textContent = `Paso ${index + 1} de ${total}`;
        els.progressPercent.textContent = pct + '%';
        els.progressFill.style.width = pct + '%';
        els.progressBar.setAttribute('aria-valuenow', String(pct));
        els.progressBar.setAttribute('aria-valuetext', `Paso ${index + 1} de ${total}`);
      }
  
      function updateButtons(id, flow) {
        const isStep = !!stepById[id];
        els.prev.hidden = !state.editing && flow.indexOf(id) === 0;
        els.prev.textContent = state.editing ? 'Volver al resumen' : 'Anterior';
        els.next.hidden = id === 'contacto';
        els.submit.hidden = id !== 'contacto';
        els.next.textContent = state.editing ? 'Guardar y continuar' : (id === 'resumen' ? 'Continuar con mis datos' : 'Siguiente');
        if (!isStep && state.editing) state.editing = false;
      }
  
      function goTo(id, focus = true) {
        syncConditions();
        const flow = buildFlow();
        if (!flow.includes(id)) id = 'resumen';
        state.current = id;
        showPanel(id);
        if (id === 'resumen') buildSummary();
        updateProgress(flow, flow.indexOf(id));
        updateButtons(id, flow);
        hideStatus();
        const target = stepById[id] ? stepById[id].el : (id === 'resumen' ? els.panelResumen : els.panelContacto);
        target.classList.remove('fade-in'); void target.offsetWidth; target.classList.add('fade-in');
        if (focus) {
          target.focus({ preventScroll: true });
          const top = form.closest('.form-card').getBoundingClientRect().top + window.scrollY - 90;
          if (Math.abs(window.scrollY - top) > 40 && window.scrollY > top) window.scrollTo({ top, behavior: 'smooth' });
        }
      }
  
      function firstIncompleteStep() {
        return activeSteps().find((s) => !validateStep(s.id, false));
      }
  
      function goNext() {
        const id = state.current;
        if (stepById[id] && !validateStep(id, true)) return;
        syncConditions();
        if (state.editing) {
          state.queue = state.queue.filter((q) => q !== id && stepById[q] && isStepActive(q, getValues()));
          if (state.queue.length) return goTo(state.queue[0]);
          const pending = firstIncompleteStep();
          if (pending) { state.queue = [pending.id]; return goTo(pending.id); }
          state.editing = false;
          return goTo('resumen');
        }
        const flow = buildFlow();
        goTo(flow[Math.min(flow.indexOf(id) + 1, flow.length - 1)]);
      }
  
      function goPrev() {
        if (state.editing) { state.editing = false; state.queue = []; return goTo('resumen'); }
        const flow = buildFlow();
        goTo(flow[Math.max(flow.indexOf(state.current) - 1, 0)]);
      }
  
      function startEdit(stepIds) {
        const v = getValues();
        const queue = stepIds.filter((id) => isStepActive(id, v));
        if (!queue.length) return;
        state.editing = true;
        state.queue = queue;
        goTo(queue[0]);
      }
  
      /* ----- Validación de pasos ----- */
      function validateStep(id, showErrors) {
        const step = stepById[id];
        if (!step) return true;
        let ok = !!(step.multi ? getValue(id).length : getValue(id));
        let message = step.multi ? 'Selecciona al menos una opción para continuar.' : 'Selecciona una opción para continuar.';
        let alcanceOk = true;
        if (!els.alcance.hidden && step.id === 'presupuesto') alcanceOk = !!getValue('alcancePresupuesto');
        if (showErrors) {
          step.el.classList.toggle('has-error', !ok);
          $('#err-' + id).textContent = ok ? '' : message;
          els.alcance.classList.toggle('has-error', !alcanceOk);
          const ae = $('#err-alcancePresupuesto');
          if (ae) ae.textContent = alcanceOk ? '' : 'Indica a qué corresponde el presupuesto.';
          if (!ok || !alcanceOk) {
            const firstInput = (ok ? els.alcance : step.el).querySelector('input');
            if (firstInput) firstInput.focus({ preventScroll: false });
          }
        }
        return ok && alcanceOk;
      }
  
      /* ----- Resumen ----- */
      function formatAnswer(name, value) {
        if (Array.isArray(value)) return value.map((x) => optionLabel(name, x)).join(', ');
        if (name === 'programasDetalle' || name === 'preferenciasDetalle') return value;
        return optionLabel(name, value);
      }
  
      function buildSummary() {
        const v = getValues();
        els.summaryList.textContent = '';
        SUMMARY_GROUPS.forEach((g) => {
          if (!g.steps.some((id) => isStepActive(id, v))) return;
          const rows = g.rows
            .map(([label, name]) => [label, name, v[name]])
            .filter(([, name, val]) => (Array.isArray(val) ? val.length : val) && (name !== 'alcancePresupuesto' || isAlcanceActive(v)));
          if (!rows.length) return;
          const box = document.createElement('div'); box.className = 'summary-group';
          const body = document.createElement('div'); body.className = 'summary-body';
          const h = document.createElement('h4'); h.textContent = g.title; body.appendChild(h);
          const dl = document.createElement('dl');
          rows.forEach(([label, name, val]) => {
            const dt = document.createElement('dt'); dt.textContent = label;
            const dd = document.createElement('dd'); dd.textContent = formatAnswer(name, val);
            dl.append(dt, dd);
          });
          body.appendChild(dl);
          const btn = document.createElement('button');
          btn.type = 'button'; btn.className = 'btn-edit'; btn.textContent = 'Editar';
          btn.setAttribute('aria-label', 'Editar: ' + g.title);
          btn.addEventListener('click', () => startEdit(g.steps));
          box.append(body, btn);
          els.summaryList.appendChild(box);
        });
      }
  
      /* ----- Contacto ----- */
      const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
  
      function normalizeWhatsapp(raw) {
        let d = String(raw).replace(/\D/g, '');
        if (d.startsWith('593')) d = d.slice(3);
        if (d.startsWith('0')) d = d.slice(1);
        return d;
      }
      const isValidWhatsapp = (d) => /^9\d{8}$/.test(d) || /^[2-7]\d{7}$/.test(d);
  
      function setFieldError(input, errId, message) {
        const p = document.getElementById(errId);
        if (p) p.textContent = message || '';
        if (input) { if (message) input.setAttribute('aria-invalid', 'true'); else input.removeAttribute('aria-invalid'); }
      }
  
      function validateContact() {
        const checks = [
          [els.nombre, 'err-nombre', els.nombre.value.trim().length >= 3, 'Escribe tu nombre completo.'],
          [els.correo, 'err-correo', EMAIL_RE.test(els.correo.value.trim()), 'Escribe un correo electrónico válido, por ejemplo nombre@correo.com.'],
          [els.whatsapp, 'err-whatsapp', isValidWhatsapp(normalizeWhatsapp(els.whatsapp.value)), 'Escribe un número válido de Ecuador, por ejemplo 98 123 4567.']
        ];
        let first = null;
        checks.forEach(([input, errId, ok, msg]) => {
          setFieldError(input, errId, ok ? '' : msg);
          if (!ok && !first) first = input;
        });
        if (first) first.focus();
        return !first;
      }
  
      /* ----- Estado de envío ----- */
      function showStatus(message, type) {
        els.status.textContent = message;
        els.status.className = 'form-status is-' + type;
        els.status.hidden = false;
      }
      function hideStatus() { els.status.hidden = true; els.status.textContent = ''; }
  
      function setSending(sending) {
        state.sending = sending;
        form.setAttribute('aria-busy', String(sending));
        $$('input, button', form).forEach((c) => { c.disabled = sending; });
        els.submit.classList.toggle('is-sending', sending);
        els.submitText.textContent = sending ? 'Enviando…' : 'Enviar solicitud';
      }
  
      /* ----- Datos y envío ----- */
      function generateId() {
        if (window.crypto && typeof window.crypto.randomUUID === 'function') return window.crypto.randomUUID();
        const bytes = new Uint8Array(16);
        if (window.crypto && window.crypto.getRandomValues) window.crypto.getRandomValues(bytes);
        else for (let i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
        bytes[6] = (bytes[6] & 0x0f) | 0x40; bytes[8] = (bytes[8] & 0x3f) | 0x80;
        const h = Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
        return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
      }
  
      /* Se envían las etiquetas legibles de cada opción; solo respuestas aplicables */
      function collectPayload() {
        const v = getValues();
        const out = { solicitudId: state.pendingId };
        activeSteps(v).forEach((s) => {
          const val = v[s.id];
          out[s.id] = Array.isArray(val) ? val.map((x) => optionLabel(s.id, x)) : optionLabel(s.id, val);
        });
        if (isAlcanceActive(v) && v.alcancePresupuesto) out.alcancePresupuesto = optionLabel('alcancePresupuesto', v.alcancePresupuesto);
        out.programasDetalle = v.programasDetalle;
        out.preferenciasDetalle = v.preferenciasDetalle;
        out.nombre = els.nombre.value.trim();
        out.correo = els.correo.value.trim();
        out.whatsapp = '+593' + normalizeWhatsapp(els.whatsapp.value);

        return out;
      }
  
      async function postToBackend(payload) {
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), TIMEOUT_MS);
        try {
          const response = await fetch(BACKEND_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=UTF-8' },
            body: JSON.stringify(payload),
            redirect: 'follow',
            credentials: 'omit',
            signal: controller.signal
          });
          const text = await response.text();
          let data;
          try { data = JSON.parse(text); } catch (_) { throw new Error('INVALID_JSON'); }
          if (!data || data.ok !== true) throw new Error('BACKEND_ERROR');
          if (String(data.solicitudId) !== payload.solicitudId) throw new Error('ID_MISMATCH');
          return data;
        } finally {
          clearTimeout(timer);
        }
      }
  
      function errorMessage(err) {
        if (err && err.name === 'AbortError') return 'La solicitud tardó demasiado en responder. Tus datos siguen aquí: pulsa «Enviar solicitud» para reintentar.';
        if (err && err.message === 'INVALID_JSON') return 'Recibimos una respuesta inesperada del servidor. Tus datos no se perdieron; puedes reintentar el envío.';
        if (err && err.message === 'BACKEND_ERROR') return 'El servidor no pudo registrar la solicitud. Tus datos no se perdieron; puedes reintentar.';
        if (err && err.message === 'ID_MISMATCH') return 'No pudimos confirmar el registro de tu solicitud. Puedes reintentar sin duplicarla.';
        return 'No pudimos enviar tu solicitud. Revisa tu conexión a internet y reintenta; tus respuestas se conservaron.';
      }
  
      async function submitRequest() {
        if (state.sending) return;
        const v = getValues();
        const missing = activeSteps(v).find((s) => !validateStep(s.id, false));
        if (missing) { state.editing = true; state.queue = [missing.id]; goTo(missing.id); validateStep(missing.id, true); return; }
        if (!validateContact()) return;
  
        if (!state.pendingId) state.pendingId = generateId(); // se conserva en reintentos
        const payload = collectPayload();
        hideStatus();
        setSending(true);
        showStatus('Enviando tu solicitud…', 'info');
        try {
          const data = await postToBackend(payload);
          onSuccess(String(data.solicitudId));
        } catch (err) {
          setSending(false);
          showStatus(errorMessage(err), 'error');
        }
      }
  
      function onSuccess(id) {
        setSending(false);
        form.reset();
        $$('[aria-invalid]', form).forEach((i) => i.removeAttribute('aria-invalid'));
        state.pendingId = null; state.editing = false; state.queue = [];
        els.successId.textContent = id;
        form.hidden = true;
        $('.progress-head').hidden = true; els.progressBar.hidden = true;
        els.success.hidden = false;
        els.success.classList.add('fade-in');
        els.success.focus();
      }
  
      function startOver() {
        els.success.hidden = true;
        form.hidden = false;
        $('.progress-head').hidden = false; els.progressBar.hidden = false;
        hideStatus();
        goTo(steps[0].id);
      }
  
      /* ----- Eventos ----- */
      form.addEventListener('change', (e) => {
        const t = e.target;
        if (!t || !t.name) return;
        handleExclusive(t);
        syncConditions();
        clearError(t.name);
        if (t.name === 'alcancePresupuesto') { els.alcance.classList.remove('has-error'); $('#err-alcancePresupuesto').textContent = ''; }
        if (stepById[t.name] && stepById[t.name].multi === false && !state.editing && state.current === t.name) updateProgress(buildFlow(), buildFlow().indexOf(t.name));
        if (t.name === 'cantidad' || t.name === 'uso') { const f = buildFlow(); updateProgress(f, f.indexOf(state.current)); }
      });
  
      form.addEventListener('input', (e) => {
        const t = e.target;
        if (t.hasAttribute && t.hasAttribute('aria-invalid')) {
          const id = 'err-' + t.id;
          setFieldError(t, id, '');
        }
      });
  
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (state.sending) return;
        if (state.current === 'contacto') submitRequest(); else goNext();
      });
      els.prev.addEventListener('click', () => { if (!state.sending) goPrev(); });
      els.btnNew.addEventListener('click', startOver);
  
      goTo(steps[0].id, false);
    }
  
    document.addEventListener('DOMContentLoaded', () => {
      initMenu();
      initYear();
      initFaq();
      initForm();
    });
  })();
  