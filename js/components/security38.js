import { h, t, e } from '../ui.js?v=31';
import { tr as L } from './deck36.js';
import { btn, input, num, select, check, form, row, tab } from './panels36.js';
import * as vault from '../modules/vault.js';
import { previewRestore, diff } from '../modules/restore38.js';
import { offline, restrict } from '../modules/network39.js';

const secret = (k, required = true) =>
  input(
    k,
    h('backupPassword') + ' ' + k,
    '',
    'password',
    'autocomplete="off" ' + (required ? 'required minlength="12"' : ''),
  );
const read = async (file, pw) => {
  if (file.size > 100 * 1024 * 1024) throw Error();
  const data = vault.checkWorkspace(await vault.unpack(JSON.parse(await file.text()), pw));
  return data.homes[data.active];
};
function compare(a, b) {
  return tab(
    ['', '+', 'Δ', '−'],
    diff(a, b).map(([k, ...counts]) => [h(k), ...counts]),
  );
}
const bytes = (n) => (n / 1048576).toFixed(2) + ' MiB';
export function security38(ctx) {
  const { pref } = ctx,
    home = vault.current(),
    plan = ctx.live();
  if (!plan) return;
  const latest = home.copies[0]?.date;
  const file = (k, req) => input(k, k, '', 'file', 'accept=".json" ' + req);
  const verify = L('Tester et comparer', 'Test and compare', 'Probar y comparar');
  const warning = L('Sauvegarde conseillée', 'Backup recommended', 'Copia recomendada');
  ctx.open(
    L('Centre de confidentialité', 'Privacy center', 'Centro de privacidad'),
    `<section class="panel36" id="security38">
 <p>IndexedDB · ${e(home.name)} · ${bytes(new Blob([JSON.stringify(vault.workspace)]).size)} · AES-GCM ${vault.secured() ? '✓' : '—'} · WebAuthn PRF ${vault.biometric() ? '✓' : '—'}</p>
 <p>localStorage · ${L('Préférences et taux', 'Preferences and rates', 'Preferencias y tipos')} · Cache Storage · PWA</p>
 <p id="space38"></p><p id="perm38"></p>
 <p>${L('Services externes', 'External services', 'Servicios externos')} · data.education.gouv.fr · calendrier.api.gouv.fr · Hebcal · Frankfurter · Open-Meteo · OpenStreetMap · Google Calendar · Outlook</p>
 ${row(btn('vault', h('lockSettings') + ' · ' + h('discreet') + ' · ' + h('guest')), btn('copies', h('copies')))}
 <p>${h('copies')} · ${latest ? new Date(latest).toLocaleString() : '—'} ${!latest || Date.now() - latest > 86400000 * Number(pref('remind38') || 7) ? warning : ''}</p>
 ${form('policy38', check('offline', '100 % ' + L('hors ligne · bloquer les services externes', 'offline · block external services', 'sin conexión · bloquear servicios externos'), offline()) + check('auto', h('automatic'), pref('autoBackup') === 'on') + input('keep', L('Copies à conserver', 'Copies to keep', 'Copias guardadas'), pref('keep38') || 5, 'number', 'required min=1 max=30') + input('hours', L('Intervalle (h)', 'Interval (h)', 'Intervalo (h)'), pref('hours38') || 24, 'number', 'required min=1 max=720') + input('remind', L('Rappel (jours)', 'Reminder (days)', 'Aviso (días)'), pref('remind38') || 7, 'number', 'required min=1 max=365'))}
 <details><summary>${h('allData')} · AES-GCM</summary>
 ${form('folder38', secret('A') + secret('B') + (window.showDirectoryPicker ? check('folder', L('Choisir un dossier', 'Choose a folder', 'Elegir carpeta')) : ''), h('export'))}</details>
 <h3>${verify}</h3><p>${L('Fichiers chiffrés complets. Foyer actif de A vers ce foyer. B facultatif pour comparaison.', 'Encrypted full backups. Active household of A into this household. B optional for comparison.', 'Copias completas cifradas. Hogar activo de A a este hogar. B opcional para comparar.')}</p>
 ${form('test38', file('A', 'required') + secret('keyA', false) + file('B', '') + secret('keyB', false), verify)}
 <p role="alert"></p><div id="preview38"></div></section>`,
  );
  const root = document.querySelector('#security38'),
    out = root.querySelector('#preview38'),
    status = root.querySelector('[role=alert]');
  navigator.storage
    ?.estimate?.()
    .then(
      (d) =>
        (root.querySelector('#space38').textContent =
          bytes(d.usage) +
          ' / ' +
          bytes(d.quota) +
          (d.quota - d.usage < 52428800 ? ' ⚠ ' + L('Espace faible', 'Low storage', 'Poco espacio') : '')),
    )
    .catch(() => {});
  for (const name of ['notifications', 'microphone', 'camera', 'geolocation'])
    navigator.permissions
      ?.query({ name })
      .then((r) => (root.querySelector('#perm38').textContent += name + ' · ' + r.state + '  '))
      .catch(() => {});
  let source, next;
  root.onclick = (ev) => {
    const a = ev.target.closest('[data-run36]')?.dataset.run36;
    if (a === 'vault') ctx.privacy();
    if (a === 'copies') ctx.copies();
    if (a === 'apply' && next && ctx.live() === plan && confirm(t('restore') + ' ?')) {
      ctx.archive(plan);
      ctx.save(next);
    }
  };
  root.onsubmit = async (ev) => {
    ev.preventDefault();
    ev.stopPropagation();
    const d = Object.fromEntries(new FormData(ev.target));
    status.textContent = '';
    try {
      if (ev.target.id === 'policy38') {
        for (const k of ['keep', 'hours', 'remind']) pref(k + '38', d[k]);
        pref('autoBackup', d.auto ? 'on' : 'off');
        pref('offline38', d.offline ? '1' : '0');
        restrict();
        return security38(ctx);
      }
      if (ev.target.id === 'folder38') {
        if (d.A !== d.B) throw Error();
        const folder = d.folder ? await window.showDirectoryPicker({ mode: 'readwrite' }) : null;
        if (!root.isConnected || !root.closest('dialog')?.open || ctx.live() !== plan) return;
        const payload = JSON.stringify(await vault.pack(vault.workspace, d.A)),
          name = 'Escale-' + Date.now() + '.json';
        if (!root.isConnected || !root.closest('dialog')?.open || ctx.live() !== plan) return;
        if (new Blob([payload]).size > 100 * 1024 * 1024) throw Error();
        if (folder) {
          const handle = await folder.getFileHandle(name, { create: true }),
            stream = await handle.createWritable();
          await stream.write(payload);
          await stream.close();
          await read(await handle.getFile(), d.A);
        } else await ctx.exportFile(name, payload, 'application/json');
        ev.target.reset();
        status.textContent = t('saved');
        return;
      }
      next = null;
      if (ev.target.id === 'test38') {
        out.replaceChildren();
        const a = await read(d.A, d.keyA),
          b = d.B.size ? await read(d.B, d.keyB) : null;
        if (!root.isConnected || !root.closest('dialog')?.open) return;
        source = a.plan;
        const years = new Set(
          [...source.vacations, ...source.events, ...source.exclusions].map((x) => x.start.slice(0, 4)),
        );
        const opts = [
          ...[...years].map((y) => ['year:' + y, y]),
          ...source.vacations.map((x) => ['trip:' + x.id, x.start + ' · ' + x.title]),
        ];
        out.innerHTML = `<h3>✓ A · ${e(a.name)}${b ? ' → B · ' + e(b.name) : ''}</h3>${b ? compare(source, b.plan) : compare(plan, source)}
 <p>${L('Fusion par identifiant. Année de début des congés, événements et exclusions. Les autres entrées restent en place.', 'Merge by ID and start year for leave, events and exclusions. Other entries stay in place.', 'Combinar por ID y año de inicio de permisos, eventos y exclusiones. Se conservan las demás entradas.')}</p>${opts.length ? form('merge38', select('part', h('restore'), opts), verify) : ''}<div id="delta38"></div>`;
        ev.target.reset();
        return;
      }
      const delta = root.querySelector('#delta38');
      delta.replaceChildren();
      next = previewRestore(plan, source, d.part);
      delta.innerHTML = compare(plan, next) + btn('apply', h('restore'), true);
    } catch {
      status.textContent =
        t('actionError') +
        ' · ' +
        L(
          'Vérifiez le fichier, le mot de passe et les membres.',
          'Check file, password and members.',
          'Comprueba archivo, contraseña y miembros.',
        );
    }
  };
  root.onchange = (ev) => {
    if (ev.target.name === 'part') {
      next = null;
      root.querySelector('#delta38').replaceChildren();
    }
    if (ev.target.type === 'file') {
      next = null;
      out.replaceChildren();
    }
  };
}
