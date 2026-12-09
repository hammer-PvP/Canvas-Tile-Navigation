import { scopedScenes, scanRegionTransfers, applyRegionTransferChanges, TRANSFER_FIELDS } from './region-transfer-service.mjs';
const t = key => game.i18n.localize(`CTN.RegionTransfer.${key}`);
const esc = v => foundry.utils.escapeHTML(String(v ?? ''));
const opt = (value,label,current) => `<option value="${esc(value)}"${value===current?' selected':''}>${esc(label)}</option>`;
const btn = (action,label) => `<button type="button" data-action="${action}">${esc(t(label))}</button>`;
const display = (field,v) => v === undefined ? '—' : field === 'choice' ? t(v?'Ask':'Free') : field === 'disabled' ? t(v?'Disabled':'Enabled') : field === 'snap' ? t(v?'Yes':'No') : String(v);
const fieldName = f => t(({choice:'Mode',disabled:'State',snap:'Snap',placement:'Placement'})[f]);
let active = null;
export class RegionTransferManager extends foundry.applications.api.ApplicationV2 {
  static DEFAULT_OPTIONS = { id:'ctn-region-transfer-manager', classes:['ctn-region-transfer-app'], position:{width:1000,height:700}, window:{title:'CTN.RegionTransfer.Title',icon:'fa-solid fa-arrows-turn-right',resizable:true} };
  scope = 'current'; folder = ''; search = ''; rows = []; selected = new Set(); pending = new Map(); reviewing = false; busy = false; report = [];
  scan() { this.rows = scanRegionTransfers(scopedScenes(this.scope,this.folder)); this.selected.clear(); this.pending.clear(); this.reviewing=false; }
  visibleRows() { const q=this.search.toLocaleLowerCase().trim(); return this.rows.filter(r => !q || `${r.scene} ${r.region} ${r.name} ${r.targets.map(x=>x.label).join(' ')}`.toLocaleLowerCase().includes(q)); }
  stage(row,field,next,restore=false) {
    if (!Object.hasOwn(row.values,field)) return;
    if (field==='placement' && next!==row.values[field] && !row.placements.includes(next)) return;
    const entry=this.pending.get(row.uuid) ?? {row,changes:{},restore:[]};
    entry.restore=entry.restore.filter(f=>f!==field);
    if (restore) entry.restore.push(field);
    if (next===row.values[field] && !restore) delete entry.changes[field]; else entry.changes[field]=next;
    if (Object.keys(entry.changes).length) this.pending.set(row.uuid,entry); else this.pending.delete(row.uuid);
  }
  rowHTML(r) {
    const pending=this.pending.get(r.uuid); const val=f=>pending?.changes[f] ?? r.values[f];
    const targets=r.targets.map(x=>`${x.reciprocal?'↔':'→'} ${x.label}${x.missing?' ('+t('Missing')+')':''}`).join('; ') || t('Missing');
    const field=(f,values)=>Object.hasOwn(r.values,f)?`<select data-field="${f}" aria-label="${esc(fieldName(f))}">${values.map(v=>opt(String(v),display(f,v),String(val(f)))).join('')}</select>`:'—';
    const placements=[...new Set([r.values.placement,...r.placements])].filter(v=>v!==undefined);
    return `<tr data-uuid="${esc(r.uuid)}"><td><input type="checkbox" data-select ${this.selected.has(r.uuid)?'checked':''} aria-label="${esc(t('Select'))}"></td><td><strong>${esc(r.scene)} / ${esc(r.region)}</strong><br><small>${esc(r.name)} · ${esc(targets)}</small>${r.targets.length>1?`<p class="hint">${esc(t('Multi'))}</p>`:''}${pending?`<small>${esc(t('Pending'))}</small>`:''}</td><td>${field('choice',[false,true])}</td><td>${field('disabled',[false,true])}</td><td>${field('snap',[false,true])}</td><td>${field('placement',placements)}</td><td>${Object.keys(r.backups).length?btn('restore-row','Restore'):'—'}</td></tr>`;
  }
  async _renderHTML() {
    const root=document.createElement('div'); root.className='ctn-region-transfer';
    if (!game.user?.isGM) { root.textContent=t('GMOnly'); return root; }
    if (!this.initialized) { this.initialized=true; this.scan(); }
    const folders=[...game.folders].filter(f=>f.type==='Scene').sort((a,b)=>a.name.localeCompare(b.name));
    const placements=[...new Set(this.rows.flatMap(r=>r.placements))];
    const report=this.report.length?`<div class="ctn-region-report">${this.report.map(s=>`<p>${esc(s)}</p>`).join('')}</div>`:'';
    if (this.reviewing) {
      root.innerHTML=`${report}<h3>${esc(t('Review'))}</h3><p>${esc(t('ReviewHint'))}</p><div class="ctn-region-table-scroll"><table><thead><tr><th>${esc(t('Region'))}</th><th>${esc(t('Field'))}</th><th>${esc(t('Before'))}</th><th>${esc(t('After'))}</th></tr></thead><tbody>${[...this.pending.values()].flatMap(e=>Object.entries(e.changes).map(([f,v])=>`<tr><td>${esc(e.row.scene)} / ${esc(e.row.region)}${f==='choice'&&!v&&e.row.targets.length>1?`<p class="hint">${esc(t('Multi'))}</p>`:''}</td><td>${esc(fieldName(f))}</td><td>${esc(display(f,e.row.values[f]))}</td><td>${esc(display(f,v))}${e.restore.includes(f)?` (${esc(t('Restore'))})`:''}</td></tr>`)).join('')}</tbody></table></div><div class="ctn-region-actions">${btn('back','Back')}${btn('apply','Apply')}</div>`;
      return root;
    }
    root.innerHTML=`${report}<p class="hint">${esc(t('Hint'))}</p><div class="ctn-region-actions"><select data-scope aria-label="${esc(t('Scope'))}">${['current','folder','world'].map(v=>opt(v,t(v),this.scope)).join('')}</select><select data-folder aria-label="${esc(t('folder'))}" ${this.scope==='folder'?'':'hidden'}>${opt('',t('ChooseFolder'),this.folder)}${folders.map(f=>opt(f.id,f.name,this.folder)).join('')}</select>${btn('scan','Scan')}</div><input type="search" data-search value="${esc(this.search)}" placeholder="${esc(t('Search'))}" autocomplete="off"><div class="ctn-region-actions">${btn('select','SelectVisible')}${btn('clear','ClearSelection')}<span data-count></span></div><div class="ctn-region-actions"><select data-bulk-field aria-label="${esc(t('Field'))}">${TRANSFER_FIELDS.map(f=>opt(f,fieldName(f),'choice')).join('')}</select><select data-bulk-value aria-label="${esc(t('After'))}"></select>${btn('stage','SetSelected')}${btn('restore','RestoreSelected')}</div><div class="ctn-region-table-scroll"><table><thead><tr><th></th><th>${esc(t('Region'))}</th>${TRANSFER_FIELDS.map(f=>`<th>${esc(fieldName(f))}</th>`).join('')}<th>${esc(t('Restore'))}</th></tr></thead><tbody data-rows></tbody></table></div><p class="hint">${esc(t('SelectionHint'))}</p><div class="ctn-region-actions">${btn('discard','Discard')}${btn('review','Review')}</div>`;
    return root;
  }
  _replaceHTML(result,content) { content.replaceChildren(result); }
  async _onRender(context,options) {
    await super._onRender(context,options); if (!game.user?.isGM) return;
    const root=this.element.querySelector('.ctn-region-transfer'); if (!root) return;
    const q=s=>root.querySelector(s); const render=()=>this.render({force:true});
    const updateCount=()=>{const c=q('[data-count]'); if(c)c.textContent=`${this.selected.size} / ${this.rows.length} · ${this.pending.size} ${t('Pending')}`;const b=q('[data-action=review]');if(b)b.disabled=!this.pending.size;};
    const bindRows=()=>{const body=q('[data-rows]');if(!body)return;body.innerHTML=this.visibleRows().map(r=>this.rowHTML(r)).join('');updateCount();};
    const refreshBulk=()=>{const f=q('[data-bulk-field]')?.value;if(!f)return;const vals=f==='placement'?[...new Set(this.rows.flatMap(r=>r.placements))]:[false,true];q('[data-bulk-value]').innerHTML=vals.map(v=>opt(String(v),display(f,v),'')).join('');};
    q('[data-scope]')?.addEventListener('change',e=>{q('[data-folder]').hidden=e.target.value!=='folder';});
    q('[data-search]')?.addEventListener('input',e=>{this.search=e.target.value;bindRows();});
    q('[data-bulk-field]')?.addEventListener('change',refreshBulk);
    const restoreRow=r=>{for(const [f,v] of Object.entries(r.backups))this.stage(r,f,v,true);};
    root.addEventListener('change',e=>{
      const tr=e.target.closest('tr[data-uuid]');if(!tr||this.busy)return;const r=this.rows.find(x=>x.uuid===tr.dataset.uuid);if(!r)return;
      if(e.target.matches('[data-select]')) {if(e.target.checked)this.selected.add(r.uuid);else this.selected.delete(r.uuid);updateCount();}
      if(e.target.dataset.field){const f=e.target.dataset.field;this.stage(r,f,f==='placement'?e.target.value:e.target.value==='true');bindRows();}
    });
    root.addEventListener('click',async e=>{
      const action=e.target.closest('[data-action]')?.dataset.action;if(!action||this.busy)return;
      if(action==='scan'){if(this.pending.size){ui.notifications.warn(t('DiscardFirst'));return;}this.scope=q('[data-scope]').value;this.folder=q('[data-folder]').value;this.report=[];this.scan();await render();return;}
      if(action==='select'){for(const r of this.visibleRows())this.selected.add(r.uuid);bindRows();}
      if(action==='clear'){this.selected.clear();bindRows();}
      if(action==='stage'){const f=q('[data-bulk-field]').value,v=q('[data-bulk-value]').value;if(!v)return;for(const r of this.rows.filter(r=>this.selected.has(r.uuid)))this.stage(r,f,f==='placement'?v:v==='true');bindRows();}
      if(action==='restore'){for(const r of this.rows.filter(r=>this.selected.has(r.uuid)))restoreRow(r);bindRows();}
      if(action==='restore-row'){const r=this.rows.find(r=>r.uuid===e.target.closest('tr')?.dataset.uuid);if(r)restoreRow(r);bindRows();}
      if(action==='discard'){this.pending.clear();bindRows();}
      if(action==='review'&&this.pending.size){this.reviewing=true;await render();}
      if(action==='back'){this.reviewing=false;await render();}
      if(action==='apply'&&this.reviewing&&game.user?.isGM){this.busy=true;root.querySelectorAll('button').forEach(b=>b.disabled=true);try{const result=await applyRegionTransferChanges([...this.pending.values()]);this.report=[`${t('Applied')}: ${result.applied.length}; ${t('Failed')}: ${result.failed.length}`,...result.failed.map(f=>`${f.uuid}: ${f.error}`)];this.scan();}catch(error){this.report=[String(error.message??error)];this.reviewing=false;}finally{this.busy=false;await render();}}
    });
    bindRows();refreshBulk();
  }
  async close(options={}) { if(this.busy)return this;if(active===this)active=null;return super.close(options); }
}
export function openRegionTransferManager(){if(!game.user?.isGM)return null;if(active?.rendered)return active;active=new RegionTransferManager();void active.render({force:true});return active;}
