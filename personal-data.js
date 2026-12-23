'use strict';

(function(root){

const VERSION = 1;
const DEFAULT_SUTRA_ID = 'sutra-1';

function createEmptyState(){
  return { version: VERSION, sutras: [], entries: [], texts: {}, dedications: [], dedicationTemplates: [] };
}

function validDate(value){
  if(typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const d = new Date(value + 'T00:00:00Z');
  return !Number.isNaN(d.valueOf()) && d.toISOString().slice(0, 10) === value;
}

function addEntry(state, input){
  if(!input || !Number.isSafeInteger(input.count) || input.count <= 0) throw new Error('count must be a positive integer');
  if(!validDate(input.date)) throw new Error('date must be a valid YYYY-MM-DD date');
  if(!state.sutras.some(s => String(s.id) === String(input.sutraId))) throw new Error('unknown sutra');
  const createdAt = input.createdAt || new Date().toISOString();
  if(typeof createdAt !== 'string' || Number.isNaN(Date.parse(createdAt))) throw new Error('createdAt must be a valid timestamp');
  const id = input.id || (createdAt + '-' + Math.random().toString(36).slice(2, 10));
  return { ...state, entries: [...state.entries, { id, date: input.date, sutraId: String(input.sutraId), count: input.count, createdAt }] };
}

function validateState(value){
  if(!value || value.version !== VERSION || !Array.isArray(value.sutras) || !Array.isArray(value.entries)) throw new Error('backup format is not supported');
  const sutraIds = new Set();
  for(const s of value.sutras){
    if(!s || typeof s.id !== 'string' || !s.id || typeof s.name !== 'string' || !s.name.trim() || !Number.isSafeInteger(s.target) || s.target < 0 || typeof s.isPrimary !== 'boolean' || sutraIds.has(s.id)) throw new Error('backup format has invalid sutra data');
    sutraIds.add(s.id);
  }
  if(value.sutras.filter(s => s.isPrimary).length > 1) throw new Error('backup format must contain one primary sutra');
  if(value.sutras.length && value.sutras.filter(s => s.isPrimary).length !== 1) throw new Error('backup format must contain one primary sutra');
  for(const e of value.entries){
    if(!e || typeof e.id !== 'string' || !e.id || !validDate(e.date) || !sutraIds.has(String(e.sutraId)) || !Number.isSafeInteger(e.count) || e.count <= 0 || typeof e.createdAt !== 'string' || Number.isNaN(Date.parse(e.createdAt))) throw new Error('backup format has invalid entry data');
  }
  return { version: VERSION, sutras: value.sutras.map(s => ({ id: s.id, name: s.name.trim(), target: s.target, isPrimary: s.isPrimary })), entries: value.entries.map(e => ({ id: e.id, date: e.date, sutraId: String(e.sutraId), count: e.count, createdAt: e.createdAt })), texts: normalizeTexts(value.texts), dedications: normalizeDedications(value.dedications), dedicationTemplates: normalizeTemplates(value.dedicationTemplates) };
}

function isPlainObject(v){ return !!v && typeof v === 'object' && !Array.isArray(v); }

function normalizeTexts(value){
  const out = {};
  if(value === undefined || value === null) return out;
  if(!isPlainObject(value)) throw new Error('backup format has invalid texts');
  for(const key of Object.keys(value)){
    const t = value[key];
    if(!isPlainObject(t) || typeof t.body !== 'string' || !t.body.trim()) throw new Error('backup format has invalid text data');
    out[String(key)] = {
      title: typeof t.title === 'string' ? t.title : '',
      sub: typeof t.sub === 'string' ? t.sub : '',
      body: t.body,
      updatedAt: typeof t.updatedAt === 'string' ? t.updatedAt : ''
    };
  }
  return out;
}

function normalizeDedications(value){
  if(value === undefined || value === null) return [];
  if(!Array.isArray(value)) throw new Error('backup format has invalid dedications');
  return value.map(d => {
    if(!isPlainObject(d) || typeof d.id !== 'string' || !d.id || !validDate(d.date) || typeof d.createdAt !== 'string' || Number.isNaN(Date.parse(d.createdAt)) || typeof d.target !== 'string' || typeof d.text !== 'string') throw new Error('backup format has invalid dedication data');
    return { id: d.id, date: d.date, createdAt: d.createdAt, target: d.target, text: d.text };
  });
}

function normalizeTemplates(value){
  if(value === undefined || value === null) return [];
  if(!Array.isArray(value)) throw new Error('backup format has invalid dedication templates');
  return value.map(t => {
    if(!isPlainObject(t) || typeof t.id !== 'string' || !t.id || typeof t.name !== 'string' || !t.name.trim() || typeof t.text !== 'string') throw new Error('backup format has invalid dedication template data');
    return { id: t.id, name: t.name, text: t.text, target: typeof t.target === 'string' ? t.target : '' };
  });
}

function exportJSON(state, exportedAt){
  const clean = validateState(state);
  return JSON.stringify({ schema: 'cundhi-personal', version: VERSION, exported_at: exportedAt || new Date().toISOString(), state: clean }, null, 2);
}

function importJSON(text){
  let data;
  try { data = typeof text === 'string' ? JSON.parse(text) : text; }
  catch(e){ throw new Error('backup JSON is invalid'); }
  if(!data || data.schema !== 'cundhi-personal' || data.version !== VERSION) throw new Error('backup format is not supported');
  return validateState(data.state);
}

function csvCell(value){
  const s = String(value == null ? '' : value);
  return /[",\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}

function exportCSV(state){
  const clean = validateState(state);
  const names = new Map(clean.sutras.map(s => [s.id, s.name]));
  const rows = [['date','sutra','count','created_at']];
  clean.entries.slice().sort((a,b) => a.date.localeCompare(b.date) || a.createdAt.localeCompare(b.createdAt)).forEach(e => {
    rows.push([e.date, names.get(e.sutraId), e.count, e.createdAt]);
  });
  return '\uFEFF' + rows.map(row => row.map(csvCell).join(',')).join('\r\n');
}

function practiceDays(state){
  const set = new Set();
  for(const e of (state && state.entries) || []) set.add(e.date);
  return Array.from(set).sort();
}

function shiftDateStr(dateStr, delta){
  const p = dateStr.split('-').map(Number);
  const d = new Date(Date.UTC(p[0], p[1] - 1, p[2] + delta));
  return d.toISOString().slice(0, 10);
}

function currentStreak(state, today){
  const set = new Set(practiceDays(state));
  let day = today || new Date().toISOString().slice(0, 10);
  if(!set.has(day)) day = shiftDateStr(day, -1);
  let n = 0;
  while(set.has(day)){ n++; day = shiftDateStr(day, -1); }
  return n;
}

function bestStreak(state){
  const days = practiceDays(state);
  let best = 0, run = 0, prev = '';
  for(const d of days){
    run = (prev && shiftDateStr(prev, 1) === d) ? run + 1 : 1;
    if(run > best) best = run;
    prev = d;
  }
  return best;
}

function badgeCount(state){
  return Math.min(12, Math.floor(practiceDays(state).length / 30));
}

const api = { createEmptyState, addEntry, exportJSON, importJSON, exportCSV, validateState, practiceDays, currentStreak, bestStreak, badgeCount };
if(typeof module !== 'undefined' && module.exports) module.exports = api;
else root.PersonalData = api;

})(typeof window !== 'undefined' ? window : globalThis);

