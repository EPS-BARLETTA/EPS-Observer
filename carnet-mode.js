'use strict';
// EPS Observer ouverte depuis le carnet EPS : on observe un élève, plusieurs élèves ou un groupe de la classe,
// et l'observation part dans la fiche de l'élève observé. Ouverte seule, rien ne change.
(() => {
  if (!CarnetKit.on) return;
  const TEACHER = 'Professeur';
  function publish() {
    const s = appState.session;
    if (!s) return;
    const observed = s.mode === 'observed';
    CarnetKit.sync('obs' + s.id, s.targets.map(t => {
      const seen = t.items.filter(i => i.plus || i.level || i.note?.trim());
      if (!seen.length && !t.comment?.trim()) return null;
      const line = i => [i.usePlusMinus && i.plus ? '×' + i.plus : '', i.useLevels && i.level ? 'niveau ' + i.level : '', i.useComment ? i.note?.trim() : ''].filter(Boolean).join(' · ') || 'Observé';
      const details = seen.map(i => ({group: 'Observable', label: i.text, value: line(i).slice(0, 400)}));
      if (t.comment?.trim()) details.push({group: 'Remarque', label: 'Commentaire', value: t.comment.trim().slice(0, 600)});
      details.push({group: 'Séance', label: 'Observateur', value: observed ? t.name : s.selfName});
      return {who: observed ? s.selfName : t.name, key: observed ? t.id : '', title: s.apsa, summary: `${s.apsa} · ${seen.length} observable${seen.length > 1 ? 's' : ''} renseigné${seen.length > 1 ? 's' : ''}`,
        badges: seen.filter(i => i.useLevels && i.level).map(i => `${i.text.split(' — ')[0]} : N${i.level}`).filter(x => x.length <= 40).slice(0, 5), details};
    }).filter(Boolean));
  }
  CarnetKit.onSave(publish);

  document.addEventListener('DOMContentLoaded', () => setTimeout(() => {
    const self = $('roleSelfInput'), target = $('roleTargetInput');
    for (const input of [self, target]) { input.readOnly = true; input.placeholder = 'Toucher pour choisir dans la classe'; }
    self.addEventListener('click', () => { self.blur(); CarnetKit.pick({title: appState.currentRole === 'observed' ? 'Qui est observé ?' : 'Qui observe ?', groups: appState.currentRole === 'observed'}).then(w => { if (w) self.value = w.label; }); });
    // Un groupe garde une seule observation, partagée entre ses membres ; plusieurs élèves ont chacun la leur.
    const choose = () => CarnetKit.pick({title: 'Qui observer ?', multi: true}).then(w => !w ? [] : w.groupId ? [w.label] : w.ids.map(id => CarnetKit.person(id).name));
    target.addEventListener('click', () => { target.blur(); choose().then(names => { appState.sessionTargetsTemp = [...new Set([...(appState.sessionTargetsTemp || []), ...names])]; renderRoleTargetList(); }); });
    // Le professeur observe lui-même s'il n'a choisi personne.
    $('btnStartSession').addEventListener('click', () => { if (!self.value.trim() && appState.currentRole !== 'observed') self.value = TEACHER; }, true);
    $('btnAddTarget').onclick = () => {
      if (appState.session) choose().then(names => {
        for (const name of names) if (!appState.session.targets.some(t => t.name === name)) {
          const t = {id: uid(), name, items: makeEmptyItemsFromTemplate(), comment: ''};
          appState.session.targets.push(t); appState.session.activeTargetId = t.id;
        }
        saveState(); renderTargetTabs(); renderObservationArea();
      });
    };
    if (CarnetKit.newDay) { publish(); CarnetKit.settle(); }
  }));
})();
