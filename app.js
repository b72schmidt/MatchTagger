(function(){
  'use strict';
  var STORAGE_KEY='matchtagger_v1_state';
  var DEFAULT_TAGS=['Ballgewinn','Ballverlust','Schuss','Chance','Pressing','Standard','Konter','Flanke','Foul'];
  var state={matchName:'Neues Spiel',period:'H1',running:false,elapsedMs:0,startedAt:null,events:[],tags:DEFAULT_TAGS.slice(),lead:5,lag:5};
  var tickTimer=null;

  function $(id){return document.getElementById(id)}
  function nowElapsed(){return state.elapsedMs+(state.running&&state.startedAt?Date.now()-state.startedAt:0)}
  function formatTime(ms){var total=Math.max(0,ms)/1000;var m=Math.floor(total/60);var s=total-m*60;return pad(m)+':'+(s<10?'0':'')+s.toFixed(1)}
  function pad(n){return n<10?'0'+n:String(n)}
  function escapeXml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
  function safeName(s){return String(s||'MatchTagger').replace(/[^a-zA-Z0-9äöüÄÖÜß_-]+/g,'_').replace(/^_+|_+$/g,'')||'MatchTagger'}
  function toast(msg){var el=$('toast');el.textContent=msg;el.className='toast show';setTimeout(function(){el.className='toast'},1800)}

  function save(){
    state.matchName=$('matchName').value||'Neues Spiel';
    state.lead=parseFloat($('lead').value)||0; state.lag=parseFloat($('lag').value)||0;
    var copy={matchName:state.matchName,period:state.period,running:state.running,elapsedMs:nowElapsed(),startedAt:state.running?Date.now():null,events:state.events,tags:state.tags,lead:state.lead,lag:state.lag};
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(copy))}catch(e){}
  }
  function load(){
    try{var raw=localStorage.getItem(STORAGE_KEY);if(raw){var x=JSON.parse(raw);state.matchName=x.matchName||state.matchName;state.period=x.period||'H1';state.running=!!x.running;state.elapsedMs=Number(x.elapsedMs)||0;state.startedAt=state.running?Date.now():null;state.events=Array.isArray(x.events)?x.events:[];state.tags=Array.isArray(x.tags)&&x.tags.length?x.tags:DEFAULT_TAGS.slice();state.lead=Number(x.lead);if(isNaN(state.lead))state.lead=5;state.lag=Number(x.lag);if(isNaN(state.lag))state.lag=5;}}
    catch(e){}
  }

  function renderTags(){var grid=$('tagGrid');grid.innerHTML='';state.tags.forEach(function(name){var b=document.createElement('button');b.className='tag-button';b.textContent=name;b.addEventListener('click',function(){addTag(name)});grid.appendChild(b)});$('tagEditor').value=state.tags.join(', ')}
  function renderEvents(){var list=$('eventList');$('countBadge').textContent=String(state.events.length);if(!state.events.length){list.innerHTML='<div class="empty">Noch keine Tags.</div>';return}var html='';for(var i=state.events.length-1;i>=Math.max(0,state.events.length-20);i--){var e=state.events[i];html+='<div class="event-row"><div class="event-time">'+formatTime(e.timeMs)+'</div><div class="event-name">'+escapeHtml(e.code)+'</div><div class="event-period">'+escapeHtml(e.period)+'</div></div>'}list.innerHTML=html}
  function escapeHtml(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML}
  function render(){ $('matchName').value=state.matchName;$('periodLabel').textContent=state.period;$('lead').value=state.lead;$('lag').value=state.lag;$('startPause').textContent=state.running?'⏸ Pause':'▶ Start';renderTags();renderEvents();updateClock() }
  function updateClock(){ $('clock').textContent=formatTime(nowElapsed()) }
  function startTicker(){if(tickTimer)clearInterval(tickTimer);tickTimer=setInterval(function(){updateClock();if(state.running&&Math.floor(Date.now()/1000)%5===0)save()},100)}
  function toggleRun(){if(state.running){state.elapsedMs=nowElapsed();state.running=false;state.startedAt=null}else{state.running=true;state.startedAt=Date.now()}$('startPause').textContent=state.running?'⏸ Pause':'▶ Start';save()}
  function addTag(code){var t=nowElapsed();state.events.push({id:state.events.length+1,code:code,timeMs:t,period:state.period});renderEvents();save();if(navigator.vibrate)try{navigator.vibrate(20)}catch(e){} }
  function undo(){if(!state.events.length){toast('Keine Tags vorhanden');return}state.events.pop();renderEvents();save();toast('Letzter Tag gelöscht')}
  function togglePeriod(){state.period=state.period==='H1'?'H2':'H1';$('periodLabel').textContent=state.period;save();toast(state.period+' aktiv')}
  function resetAll(){if(!confirm('Aktuelles Spiel und alle Tags löschen?'))return;state.running=false;state.elapsedMs=0;state.startedAt=null;state.events=[];state.period='H1';state.matchName='Neues Spiel';render();save();toast('Neues Spiel gestartet')}
  function applyTags(){var parts=$('tagEditor').value.split(',').map(function(s){return s.trim()}).filter(function(s){return !!s});if(!parts.length){toast('Mindestens ein Tag nötig');return}state.tags=parts.slice(0,30);renderTags();save();toast('Tags gespeichert')}

  function buildXml(){
    var lead=Math.max(0,parseFloat($('lead').value)||0),lag=Math.max(0,parseFloat($('lag').value)||0);
    var lines=['<?xml version="1.0" encoding="UTF-8"?>','<file>','  <ALL_INSTANCES>'];
    state.events.forEach(function(e,idx){var sec=e.timeMs/1000;var start=Math.max(0,sec-lead);var end=sec+lag;lines.push('    <instance>','      <ID>'+String(idx+1)+'</ID>','      <start>'+start.toFixed(3)+'</start>','      <end>'+end.toFixed(3)+'</end>','      <code>'+escapeXml(e.code)+'</code>','      <label>','        <group>Period</group>','        <text>'+escapeXml(e.period)+'</text>','      </label>','    </instance>')});
    lines.push('  </ALL_INSTANCES>','  <ROWS>');
    state.tags.forEach(function(code,idx){lines.push('    <row>','      <sort_order>'+String(idx+1)+'</sort_order>','      <code>'+escapeXml(code)+'</code>','      <R>49151</R>','      <G>57343</G>','      <B>65535</B>','    </row>')});
    lines.push('  </ROWS>','</file>');return lines.join('\n')
  }
  function exportXml(){save();var xml=buildXml();var filename=safeName(state.matchName)+'_Sportscode.xml';var ua=navigator.userAgent||'';var oldIOS=/OS 12_/.test(ua)||/OS 12\b/.test(ua);
    if(!oldIOS&&typeof Blob!=='undefined'&&window.URL&&URL.createObjectURL){try{var blob=new Blob([xml],{type:'application/xml;charset=utf-8'});var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(url)},1000);toast('XML erstellt');return}catch(e){}}
    try{var data='data:application/xml;charset=utf-8,'+encodeURIComponent(xml);var w=window.open(data,'_blank');if(!w){location.href=data}toast('XML geöffnet – über Teilen sichern')}catch(e){showXml();toast('XML unten anzeigen/kopieren')}
  }
  function showXml(){var p=$('xmlPreview');p.hidden=false;p.value=buildXml();p.focus();p.setSelectionRange(0,0)}
  function copyXml(){var xml=buildXml();if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(xml).then(function(){toast('XML kopiert')},function(){fallbackCopy(xml)})}else{fallbackCopy(xml)}}
  function fallbackCopy(xml){var p=$('xmlPreview');p.hidden=false;p.value=xml;p.focus();p.select();try{document.execCommand('copy');toast('XML kopiert')}catch(e){toast('XML markieren und kopieren')}}

  function bind(){
    $('startPause').addEventListener('click',toggleRun);$('periodBtn').addEventListener('click',togglePeriod);$('undoBtn').addEventListener('click',undo);$('resetBtn').addEventListener('click',resetAll);$('applyTags').addEventListener('click',applyTags);$('exportBtn').addEventListener('click',exportXml);$('showXmlBtn').addEventListener('click',showXml);$('copyXmlBtn').addEventListener('click',copyXml);$('matchName').addEventListener('change',save);$('lead').addEventListener('change',save);$('lag').addEventListener('change',save);window.addEventListener('pagehide',save);document.addEventListener('visibilitychange',function(){if(document.hidden)save();else if(state.running){state.elapsedMs=Number(JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}').elapsedMs)||state.elapsedMs;state.startedAt=Date.now();updateClock()}})
  }
  function registerSW(){if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(function(){})}}

  load();bind();render();startTicker();registerSW();
})();
