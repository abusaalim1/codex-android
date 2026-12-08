/* Invited agents: the + menu invite sheet and the right-hand participants panel.
   Only Codex and user-configured local models exist here. The chat itself stays in app.js. */
(() => {
  'use strict';
  const AGENTS = [
    {id:'local',provider:'local',name:'Local',account:'Local'},
  ];
  const EFFORTS = {none:'None', minimal:'Minimal', low:'Light', medium:'Medium', high:'High', xhigh:'Extra High', max:'Max', ultra:'Ultra'};
  const MODES = [{id:'chat', label:'대화만'}, {id:'read', label:'프로젝트 읽기'}, {id:'write', label:'프로젝트 수정'}];
  const PROVIDER_STATE = {ready:'연결됨', missing:'CLI 설치 필요', login_required:'로그인 필요', unverified:'상태 확인 불가', unavailable:'실행 확인 필요', unsupported:'업데이트 필요', unchecked:'확인 전', installing:'설치 중…', login:'로그인 진행 중…'};
  window.MobileCodexAgents = { init({call, getState, toast, show, close, closeAddMenu, closeFilePanel, openAccounts, openLinuxSettings, usageGauge, usageTime, getCharacters, characterIcon, agentAvatar}) {
    const t = window.MobileCodexLocale?.t || (text => text);
    const $ = id => document.getElementById(id);
    const el = (tag, text, cls) => { const e = document.createElement(tag); if (text != null) e.textContent = text; if (cls) e.className = cls; return e; };
    const btn = (text, fn, cls = 'secondary-button') => { const e = el('button', text, cls); e.type = 'button'; e.onclick = () => Promise.resolve().then(fn).catch(error => toast(error.message)); return e; };
    const catalog = []; const expanded = new Set();
    let providerCheck = null, panelSignature = '', inviteSignature = '', historySignature='', clockState=null, clockReceivedAt=0;
    const providerOf = id => AGENTS.find(a => a.id === id)?.provider || id;
    const cap = id => id==='local'?{id:'local',state:(getState().localModels||[]).length?'ready':'unavailable',
      models:(getState().localModels||[]).map(m=>({id:m.key,label:m.label+' · '+m.model,efforts:[]}))}:catalog.find(c=>c.id===providerOf(id))||{};
    const inviteAgents=()=>AGENTS.filter(a=>a.id!=='local'||(getState().localModels||[]).length||agents().some(x=>x.id==='local'));
    const accountName = provider => AGENTS.find(a => a.provider === provider)?.account || provider;
    const agents = () => (getState().agents || []).filter(a => a.enabled !== false && a.id !== 'claude' && a.id !== 'gemini');
    const defaultsFor = id => {
      const models=cap(id).models||[],pref=getState().providerDefaults?.[providerOf(id)]||{};
      const model=pref.model?models.find(m=>m.id===pref.model):models.find(m=>m.isDefault)||models[0];
      const efforts=model?.efforts||[];
      return {model:pref.model||model?.id||'',effort:pref.effort|| (efforts.includes(model?.defaultEffort)?model.defaultEffort:efforts[0]||'')};
    };
    function mergeProviders(list) {
      for (const p of list || []) { if (p.id === 'claude' || p.id === 'agy') continue; const at = catalog.findIndex(c => c.id === p.id); if (at < 0) catalog.push(p); else catalog[at] = p; }
      renderPanel(); if (!$('invite-dialog').hidden && $('invite-dialog').open) renderInvite();
    }
    async function refreshProviders(force = false) {
      if (providerCheck) return providerCheck;
      providerCheck = call('agents.providers.check', {force}).then(result => mergeProviders(result.providers)).catch(error => {
        $('invite-status').textContent = error.message;
      }).finally(() => { providerCheck = null; });
      return providerCheck;
    }
    const setAgents = changes => call('chat.agents.set', {agents:changes});

    // ---- Selects ------------------------------------------------------------------
    function select(options, value, label) {
      const e = el('select'); e.setAttribute('aria-label', label);
      if (value && !options.some(o => o.id === value)) options = [...options, {id:value, label:value + ' · ' + t('목록 확인 필요')}];
      for (const o of options) { const opt = el('option', o.label); opt.value = o.id; e.append(opt); }
      e.addEventListener('blur', () => queueMicrotask(renderPanel));
      e.value = value || ''; return e;
    }
    function field(label, input) { const l = el('label', null, 'option-field agent-field'); l.append(el('span', label), input); return l; }
    function effortOptions(values, fallback) {
      return values.length ? values.map(id => ({id, label:EFFORTS[id] || id})) : [{id:'', label:t(fallback)}];
    }

    // ---- Participants panel ---------------------------------------------------------
    function duration(ms) {
      const sec=Math.max(0,Math.floor((Number(ms)||0)/1000));
      return Math.floor(sec/60)+':'+String(sec%60).padStart(2,'0');
    }
    function updateClocks() {
      if($('agents-panel')?.hidden)return;
      const clocks=getState().agentRun?.clocks||{};
      for(const host of document.querySelectorAll('[data-agent-clock]')){
        const id=host.dataset.agentClock,clock=clocks[id]||(id==='codex'?getState().codexClock:null);
        host.hidden=!clock;
        if(clock)host.textContent=t(id==='codex'?'경과 시간 {time}':'작업 시간 {time}',{time:duration(Number(clock.ms)+(clock.running?Math.max(0,performance.now()-clockReceivedAt):0))});
      }
    }
    window.setInterval(updateClocks,1000);
    function invocationAccount(row,state){
      const agent=row.agent==='codex'?'Codex':row.agent;
      const account=(state.accounts||[]).find(a=>a.key&&a.key===row.accountKey);
      return agent+(account?' · '+(account.label||account.email||''):row.agent==='codex'&&row.accountKey?' · '+row.accountKey.slice(0,10):'');
    }
    function renderInvocationHistory() {
      const panel=$('agents-panel'),state=getState();
      if(!panel||panel.hidden)return;
      let host=$('agent-invocation-history');
      if(!host){
        host=el('details',null,'agent-invocation-history');host.id='agent-invocation-history';
        host.append(el('summary'),el('div',null,'agent-invocation-body'));
        $('agents-list').after(host);
      }
      const rows=Array.isArray(state.invocations)?state.invocations:[];
      const key=JSON.stringify([state.threadId,rows,state.accounts,window.MobileCodexLocale?.language?.()]);
      if(key===historySignature)return;historySignature=key;
      host.querySelector('summary').textContent=t('호출 이력 · 최근 {count}건',{count:rows.length});
      const body=host.querySelector('.agent-invocation-body');body.replaceChildren();
      if(!rows.length){body.append(el('p',t('기록된 호출이 없습니다.'),'muted'));return;}
      const counts=new Map();
      for(const row of rows){const label=invocationAccount(row,state),key=row.agent+'|'+(row.accountKey||'');const current=counts.get(key)||{label,n:0,user:0,peer:0};current.n++;if(row.callers?.includes('user'))current.user++;else if(row.callers?.length)current.peer++;counts.set(key,current);}
      for(const v of counts.values())body.append(el('p',v.label+' · '+t('{count}회 호출',{count:v.n})+' · '+t('사용자 {user} / 동료 {peer}',{user:v.user,peer:v.peer}),'agent-invocation-summary'));
      const list=el('div',null,'agent-invocation-rows'),statusLabels={running:'실행 중',completed:'완료',failed:'실패',interrupted:'중단',unknown:'종료 상태 확인 불가'};
      const callers={user:t('사용자'),codex:'Codex'};
      for(const row of rows){
        const item=el('div',null,'agent-invocation-row');
        const source=(row.callers||[]).map(id=>callers[id]).filter(Boolean).join(', ');
        const date=new Date(Number(row.startedAt));const when=Number.isFinite(date.getTime())?date.toLocaleString(window.MobileCodexLocale?.language?.()):'';
        item.append(el('strong',invocationAccount(row,state)),el('small',[when,t(statusLabels[row.status]||'종료 상태 확인 불가'),source?t('호출: {name}',{name:source}):'',Number.isFinite(row.workMs)?duration(row.workMs):''].filter(Boolean).join(' · ')));
        list.append(item);
      }
      body.append(list);
    }
    function status(id) {
      const run = getState().agentRun;
      if (run?.active?.includes(id) || run?.current === id) return run?.states?.[id] || 'responding';
      if (run?.queue?.includes(id)) return 'queued';
      return 'idle';
    }
    const STATUS_LABEL = {responding:'응답 중', working:'작업 중', waiting:'작업 차례 대기', approval:'승인 대기', queued:'차례 대기', idle:'대기'};
    function avatar(id, name, character) { return agentAvatar(id, name, character); }
    function codexSettings() {
      const state = getState(), box = el('div', null, 'agent-settings');
      const models = (state.models || []).filter(m => !m.hidden).map(m => ({id:m.model || m.id, label:m.displayName || m.model || m.id}));
      const model = select(models.length ? models : [{id:'', label:t('모델 목록 조회 필요')}], $('model').value, t('Codex 모델'));
      model.disabled = !models.length;
      model.onchange = () => { $('model').value = model.value; $('model').dispatchEvent(new Event('change')); panelSignature = ''; renderPanel(); };
      const effort = el('select'); effort.setAttribute('aria-label', t('Codex 추론'));
      for (const option of $('effort').options) { const copy = el('option', option.textContent); copy.value = option.value; effort.append(copy); }
      effort.value = $('effort').value; effort.disabled = $('effort').disabled;
      effort.onchange = () => { $('effort').value = effort.value; $('effort').dispatchEvent(new Event('change')); };
      const approval = select([...$('approval-mode').options].map(o => ({id:o.value, label:o.textContent})), state.approvalMode || 'auto-review', t('Codex 승인 방식'));
      approval.disabled = !!state.busy;
      approval.onchange = () => { $('approval-mode').value = approval.value; $('approval-mode').dispatchEvent(new Event('change')); };
      box.append(field(t('모델'), model), field(t('추론'), effort), field(t('승인 방식'), approval), el('small', t('하단 모델 선택과 같은 설정입니다.'), 'muted'));
      return box;
    }
    function agentSettings(agent) {
      const box = el('div', null, 'agent-settings'), info = cap(agent.id), available = info.models || [];
      const model = select(available.length ? available.map(m => ({id:m.id, label:agent.id==='local'?m.label:m.label && m.label !== m.id ? m.label + ' · ' + m.id : m.id}))
        : [{id:'', label:t(info.state === 'ready' ? '모델 목록 조회 실패' : '로그인 후 모델 조회')}], agent.model, agent.name + ' ' + t('모델'));
      model.disabled = !available.length;
      const chosen = available.find(m => m.id === (agent.model || model.value)), values = chosen?.efforts || [];
      const effort = select(effortOptions(values, chosen?.effortSupported === false ? '추론 강도 조절 미지원' : '추론 설정 정보 없음'), agent.effort, agent.name + ' ' + t('추론'));
      effort.disabled = !values.length;
      const mode = select((agent.id==='local'?MODES.slice(0,1):MODES).map(m => ({id:m.id, label:t(m.label)})), agent.mode || 'chat', agent.name + ' ' + t('권한'));
      const approvalOptions = [{id:'ask', label:t('승인 받기')}];
      approvalOptions.push({id:'allow-all', label:t('모두 허용')});
      const approvalValue = agent.approvalMode || 'ask', supported = approvalOptions.some(o => o.id === approvalValue);
      if (!supported) approvalOptions.unshift({id:'', label:t('승인 방식 선택')});
      const approval = select(approvalOptions, supported ? approvalValue : '', agent.name + ' ' + t('승인 방식'));
      approval.disabled = agent.mode !== 'write';
      approval.onchange = () => { if (approval.value) return setAgents([{id:agent.id, approvalMode:approval.value}]); };
      model.onchange = () => {
        const next = available.find(m => m.id === model.value), levels = next?.efforts || [];
        return setAgents([{id:agent.id, model:model.value, effort:levels.includes(agent.effort) ? agent.effort : levels.includes(next?.defaultEffort) ? next.defaultEffort : levels[0] || ''}]);
      };
      effort.onchange = () => setAgents([{id:agent.id, effort:effort.value}]);
      mode.onchange = () => { approval.disabled = mode.value !== 'write'; return setAgents([{id:agent.id, mode:mode.value}]); };
      const remove = btn(t('대화에서 내보내기'), () => setAgents([{id:agent.id, enabled:false}]), 'secondary-button agent-remove');
      const packs = (getCharacters()?.packs || []).filter(p => p.valid !== false && p.id !== 'builtin');
      const character = select([{id:'', label:t('기본 캐릭터')}, ...packs.map(p => ({id:p.id, label:p.name || p.id}))], packs.some(p=>p.id===agent.character) ? agent.character : '', agent.name + ' ' + t('캐릭터'));
      character.onchange = () => setAgents([{id:agent.id, character:character.value}]);
      box.append(field(t('모델'),model));
      if(agent.alias)box.append(el('small','@'+agent.alias,'muted'));
      if(agent.id!=='local')box.append(field(t('추론'),effort),field(t('권한'),mode),field(t('승인 방식'),approval));
      else box.append(el('small',t('로컬 모델은 대화 전용입니다.'),'muted'));
      box.append(field(t('캐릭터'),character));
      if (info.state && info.state !== 'ready') box.append(el('p', t(PROVIDER_STATE[info.state] || '확인 전') + (info.reason ? ' · ' + info.reason : ''), 'agent-warning'), btn(t('계정 연결'), openAccounts));
      box.append(remove);
      return box;
    }
    function card(id, name, detail, settings, character = '') {
      const section = el('section', null, 'agent-card'), current = status(id);
      section.dataset.agent = id; section.dataset.status = current;
      const row = el('button', null, 'agent-row'); row.type = 'button'; row.setAttribute('aria-expanded', String(expanded.has(id)));
      const copy = el('span', null, 'agent-copy'); copy.append(el('strong', name), el('small', [t(STATUS_LABEL[current]), detail].filter(Boolean).join(' · ')));
      const clock=el('small',null,'agent-work-time');clock.dataset.agentClock=id;clock.hidden=true;copy.append(clock);
      const chevron = document.createElementNS('http://www.w3.org/2000/svg', 'svg'), use = document.createElementNS('http://www.w3.org/2000/svg', 'use');
      use.setAttribute('href', '#i-down'); chevron.append(use); chevron.setAttribute('class', 'agent-chevron'); chevron.setAttribute('aria-hidden', 'true');
      row.append(avatar(id, name, character), copy, chevron);
      row.onclick = () => { if (expanded.has(id)) expanded.delete(id); else expanded.add(id); panelSignature = ''; renderPanel(); };
      section.append(row); if (expanded.has(id)) section.append(settings());
      return section;
    }
    function renderAvatars() {
      const target = $('agents-avatars'); if (!target) return;
      target.replaceChildren(avatar('codex',getState().codexName||'Codex'), ...agents().map(a => avatar(a.id, a.name, a.character)));
      $('agents-toggle').classList.toggle('grouped', agents().length > 0);
    }
    function renderPanel() {
      renderAvatars();
      const panel = $('agents-panel'); if (!panel || panel.hidden) return;
      const state = getState(); renderInvocationHistory();
      if(clockState!==state){clockState=state;clockReceivedAt=performance.now();}
      const signature = JSON.stringify([state.threadId, state.agents, state.agentRun, !!state.codexClock,state.localModels,state.codexName, getCharacters()?.packs, getCharacters()?.selectedPackId, state.approvalMode, state.busy, catalog, state.models?.length, $('model').value, $('effort').value, [...expanded], window.MobileCodexLocale?.language?.()]);
      // Never rebuild a select the user is operating.
      if (signature === panelSignature || (panel.contains(document.activeElement) && document.activeElement.tagName === 'SELECT')) { updateClocks(); return; }
      panelSignature = signature;
      const modelName = id => (state.models || []).find(m => (m.model || m.id) === id)?.displayName || id;
      const list = [card('codex', state.codexName||'Codex', modelName($('model').value), codexSettings)];
      for (const agent of agents()) list.push(card(agent.id, agent.name, (agent.id==='local'?cap(agent.id).models?.find(m=>m.id===agent.model)?.label||t('등록된 로컬 모델을 찾을 수 없습니다.'):agent.model) || t(PROVIDER_STATE[cap(agent.id).state] || '확인 전'), () => agentSettings(agent), agent.character));
      $('agents-list').replaceChildren(...list); updateClocks();
      $('agents-invite').disabled = inviteAgents().every(a => agents().some(x => x.id === a.id));
    }
    function setPanelOpen(open) {
      $('agents-panel').hidden = !open; $('agents-toggle').setAttribute('aria-expanded', String(open));
      if (open) { closeFilePanel(); panelSignature = ''; renderPanel(); if (!catalog.length) refreshProviders(); }
    }

    // ---- Invite sheet -----------------------------------------------------------------
    const picks = new Map();
    function renderInvite() {
      const joined = new Set(agents().map(a => a.id)), workspace = getState().workspace;
      const signature = JSON.stringify([catalog,getState().localModels,getState().providerDefaults,[...joined],[...picks],workspace?.selected,!!providerCheck]);
      if (signature === inviteSignature) return; inviteSignature = signature;
      const rows = inviteAgents().map(agent => {
        const info = cap(agent.id), ready = info.state === 'ready' && (agent.id!=='local'||info.models.some(m=>m.id===defaultsFor(agent.id).model)), inside = joined.has(agent.id), pick = picks.get(agent.id);
        const row = el('div', null, 'invite-row'); row.dataset.agent = agent.id;
        const check = el('input'); check.type = 'checkbox'; check.id = 'invite-' + agent.id; check.checked = inside || !!pick; check.disabled = inside || !ready;
        check.onchange = () => { if (check.checked) picks.set(agent.id, {mode:agent.id==='local'?'chat':workspace?.selected ? 'read' : 'chat'}); else picks.delete(agent.id); renderInvite(); };
        const label = el('label', null, 'invite-label'); label.htmlFor = check.id;
        const copy = el('span', null, 'agent-copy');
        copy.append(el('strong',getState().providerDefaults?.[agent.provider]?.name||agent.name), el('small', inside ? t('대화에 참여 중') : ready ? ((agent.id==='local'?info.models.find(m=>m.id===defaultsFor(agent.id).model)?.label:defaultsFor(agent.id).model)||t('모델 목록 조회 필요')) : t(providerCheck && !info.state ? '상태 확인 중…' : PROVIDER_STATE[info.state] || '확인 전')));
        label.append(check, avatar(agent.id, agent.name), copy); row.append(label);
        if (!ready && !inside && agent.id!=='local') row.append(btn(t('계정 연결'), () => { close('invite-dialog'); openAccounts(); }, 'secondary-button invite-connect'));
        if (pick) {
          const mode = select((agent.id==='local'?MODES.slice(0,1):MODES).map(m => ({id:m.id, label:t(m.label)})), pick.mode, agent.name + ' ' + t('권한'));
          mode.onchange = () => { pick.mode = mode.value; };
          row.append(field(t('권한'), mode));
          if (pick.mode !== 'chat' && !workspace?.selected) row.append(el('p', t('작업 폴더를 선택해야 파일 권한을 쓸 수 있습니다.'), 'agent-warning'));
        }
        return row;
      });
      $('invite-list').replaceChildren(...rows);
      $('invite-confirm').disabled = !picks.size;
      if (!providerCheck) $('invite-status').textContent = picks.size ? '' : t('함께 대화할 에이전트를 선택해 주세요.');
    }
    async function openInvite() {
      closeAddMenu(); picks.clear(); inviteSignature = ''; $('invite-status').textContent = t('연결 상태를 확인하는 중…');
      show('invite-dialog'); renderInvite();
      await refreshProviders(); inviteSignature = ''; renderInvite();
    }
    async function confirmInvite() {
      const changes = [...picks].map(([id, pick]) => ({id, ...defaultsFor(id), mode:pick.mode, enabled:true}));
      if (!changes.length) return;
      $('invite-confirm').disabled = true;
      try { await setAgents(changes); close('invite-dialog'); toast(t('{names} 님을 대화에 초대했습니다.', {names:changes.map(c => AGENTS.find(a => a.id === c.id).name).join(', ')})); }
      finally { $('invite-confirm').disabled = !picks.size; }
    }

    function mountAccounts() {}

    // ---- Wiring -------------------------------------------------------------------------------
    $('composer-invite').addEventListener('click', () => openInvite().catch(error => toast(error.message)));
    $('agents-invite').addEventListener('click', () => openInvite().catch(error => toast(error.message)));
    $('invite-confirm').addEventListener('click', () => confirmInvite().catch(error => toast(error.message)));
    $('agents-toggle').addEventListener('click', () => setPanelOpen($('agents-panel').hidden));
    $('agents-close').addEventListener('click', () => setPanelOpen(false));
    $('files-toggle').addEventListener('click', () => { if (!$('agents-panel').hidden) setPanelOpen(false); }, true);
    $('agents-panel').addEventListener('keydown', e => { if (e.key === 'Escape') { setPanelOpen(false); $('agents-toggle').focus(); } });
    mountAccounts();
    mergeProviders(getState().agentProviders);

    function event(name, data) {
      if (name === 'agents.error') toast(data.message);
      if (name === 'agents.providers') mergeProviders(data.providers);
    }
    /** Participants in a mention autocomplete: everyone in this chat, then @all. */
    function mentionChoices(query) {
      if (!agents().length) return [];
      const members=[{id:'codex',name:getState().codexName||'Codex',alias:getState().codexAlias},...agents()];
      const people=[...members.flatMap(a=>[{id:a.id,name:a.name},...(a.alias?[{id:a.alias,name:a.name}]:[])]),{id:'all',name:t('모두')}];
      const q = String(query || '').toLowerCase();
      return people.filter(p => !q || p.id.startsWith(q) || p.name.toLowerCase().startsWith(q));
    }
    function render() {
      if (getState().agentProviders?.length) for (const p of getState().agentProviders) if (!catalog.some(c => c.id === p.id && JSON.stringify(c) === JSON.stringify(p))) { mergeProviders(getState().agentProviders); break; }
      renderPanel(); if($('invite-dialog')?.open)renderInvite();
    }
    function localize() { mountAccounts(); panelSignature = ''; inviteSignature = ''; renderPanel(); }
    return {event, render, refreshProviders, localize, mentionChoices, grouped:() => agents().length > 0, closePanel:() => setPanelOpen(false)};
  }};
})();
