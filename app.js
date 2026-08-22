(function(){
  'use strict';

  var STORAGE_KEY='matchtagger_v2_state';
  var DEFAULT_TAGS=['Ballgewinn','Ballverlust','Schuss','Tor','Chance','Pressing','Konter','Flanke','Ecke','Freistoß','Foul','Standard'];
  var state={
    matchName:'Mein Team - Gegner',
    ourTeamName:'Mein Team',
    oppTeamName:'Gegner',
    selectedTeam:'our',
    period:'H1',
    running:false,
    elapsedMs:0,
    startedAt:null,
    events:[],
    nextEventId:1,
    tags:DEFAULT_TAGS.slice(),
    lead:5,
    lag:5
  };
  var tickTimer=null;

  function $(id){return document.getElementById(id)}
  function pad(n){return n<10?'0'+n:String(n)}
  function nowElapsed(){return state.elapsedMs+(state.running&&state.startedAt?Date.now()-state.startedAt:0)}
  function formatTime(ms){
    var total=Math.max(0,ms)/1000;
    var m=Math.floor(total/60);
    var s=total-m*60;
    return pad(m)+':'+(s<10?'0':'')+s.toFixed(1);
  }
  function escapeXml(s){return String(s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
  function escapeHtml(s){var d=document.createElement('div');d.textContent=s;return d.innerHTML}
  function safeName(s){return String(s||'MatchTagger').replace(/[^a-zA-Z0-9äöüÄÖÜß_-]+/g,'_').replace(/^_+|_+$/g,'')||'MatchTagger'}
  function periodText(){return state.period==='H1'?'1. HZ':'2. HZ'}
  function selectedTeamName(){return state.selectedTeam==='our'?state.ourTeamName:state.oppTeamName}
  function toast(msg){var el=$('toast');el.textContent=msg;el.className='toast show';setTimeout(function(){el.className='toast'},1400)}

  function normalizeState(x){
    if(!x)return;
    state.matchName=x.matchName||state.matchName;
    state.ourTeamName=x.ourTeamName||state.ourTeamName;
    state.oppTeamName=x.oppTeamName||state.oppTeamName;
    state.selectedTeam=x.selectedTeam==='opp'?'opp':'our';
    state.period=x.period==='H2'?'H2':'H1';
    state.running=!!x.running;
    state.elapsedMs=Number(x.elapsedMs)||0;
    state.startedAt=state.running?Date.now():null;
    state.events=Array.isArray(x.events)?x.events:[];
    state.nextEventId=Number(x.nextEventId)||1;
    if(state.events.length){
      var maxId=0;
      state.events.forEach(function(e){if(Number(e.id)>maxId)maxId=Number(e.id)});
      if(state.nextEventId<=maxId)state.nextEventId=maxId+1;
    }
    state.tags=Array.isArray(x.tags)&&x.tags.length?x.tags:DEFAULT_TAGS.slice();
    state.lead=Number(x.lead); if(isNaN(state.lead))state.lead=5;
    state.lag=Number(x.lag); if(isNaN(state.lag))state.lag=5;
  }

  function save(){
    state.matchName=$('matchName').value||'Mein Team - Gegner';
    state.ourTeamName=$('ourTeamName').value||'Mein Team';
    state.oppTeamName=$('oppTeamName').value||'Gegner';
    state.lead=parseFloat($('lead').value); if(isNaN(state.lead))state.lead=0;
    state.lag=parseFloat($('lag').value); if(isNaN(state.lag))state.lag=0;
    var copy={
      matchName:state.matchName,
      ourTeamName:state.ourTeamName,
      oppTeamName:state.oppTeamName,
      selectedTeam:state.selectedTeam,
      period:state.period,
      running:state.running,
      elapsedMs:nowElapsed(),
      startedAt:state.running?Date.now():null,
      events:state.events,
      nextEventId:state.nextEventId,
      tags:state.tags,
      lead:state.lead,
      lag:state.lag
    };
    try{localStorage.setItem(STORAGE_KEY,JSON.stringify(copy))}catch(e){}
  }

  function load(){
    try{
      var raw=localStorage.getItem(STORAGE_KEY);
      if(raw)normalizeState(JSON.parse(raw));
      else{
        var old=localStorage.getItem('matchtagger_v1_state');
        if(old){
          var o=JSON.parse(old);
          state.matchName=o.matchName||state.matchName;
          state.period=o.period||'H1';
          state.elapsedMs=Number(o.elapsedMs)||0;
          state.events=Array.isArray(o.events)?o.events:[];
          state.tags=Array.isArray(o.tags)&&o.tags.length?o.tags:DEFAULT_TAGS.slice();
          state.lead=Number(o.lead)||5;
          state.lag=Number(o.lag)||5;
          state.events.forEach(function(e,i){
            if(!e.id)e.id=i+1;
            if(!e.team)e.team='our';
            if(!e.teamName)e.teamName=state.ourTeamName;
          });
          state.nextEventId=state.events.length+1;
        }
      }
    }catch(e){}
  }

  function updateTeamButtons(){
    $('ourTeamBtn').textContent=state.ourTeamName.toUpperCase();
    $('oppTeamBtn').textContent=state.oppTeamName.toUpperCase();
    $('ourTeamBtn').className='team-btn'+(state.selectedTeam==='our'?' active':'');
    $('oppTeamBtn').className='team-btn'+(state.selectedTeam==='opp'?' active':'');
  }

  function countsForSelectedTeam(){
    var counts={};
    state.events.forEach(function(e){
      var team=e.team||'our';
      if(team===state.selectedTeam)counts[e.code]=(counts[e.code]||0)+1;
    });
    return counts;
  }

  function renderTags(){
    var grid=$('tagGrid');
    var counts=countsForSelectedTeam();
    grid.innerHTML='';
    state.tags.forEach(function(name){
      var b=document.createElement('button');
      b.className='tag-button';
      b.setAttribute('type','button');
      var label=document.createElement('span');
      label.className='tag-label';
      label.textContent=name;
      var count=document.createElement('span');
      count.className='tag-count';
      count.textContent=String(counts[name]||0);
      b.appendChild(label);
      b.appendChild(count);
      b.addEventListener('click',function(){addTag(name)});
      grid.appendChild(b);
    });
    $('tagEditor').value=state.tags.join(', ');
  }

  function renderEvents(){
    var list=$('eventList');
    $('countBadge').textContent=String(state.events.length);
    if(!state.events.length){list.innerHTML='<div class="empty">Noch keine Tags.</div>';return}
    var html='';
    for(var i=state.events.length-1;i>=Math.max(0,state.events.length-24);i--){
      var e=state.events[i];
      var tname=e.teamName||((e.team||'our')==='our'?state.ourTeamName:state.oppTeamName);
      html+='<div class="event-row">'+
        '<div class="event-time">'+formatTime(e.timeMs)+'</div>'+
        '<div class="event-main"><div class="event-name">'+escapeHtml(e.code)+'</div><div class="event-team">'+escapeHtml(tname)+'</div></div>'+
        '<div class="event-period">'+(e.period==='H2'?'2.HZ':'1.HZ')+'</div></div>';
    }
    list.innerHTML=html;
  }

  function updateStatus(){
    var status=state.running?'LÄUFT':'PAUSE';
    $('statusLine').textContent=status+' · '+periodText()+' · '+selectedTeamName();
    $('statusLine').className='status-line'+(state.running?' running':'');
  }

  function render(){
    $('matchName').value=state.matchName;
    $('ourTeamName').value=state.ourTeamName;
    $('oppTeamName').value=state.oppTeamName;
    $('periodLabel').textContent=periodText();
    $('periodBtn').textContent=state.period==='H1'?'⇄ 2. HZ':'⇄ 1. HZ';
    $('lead').value=state.lead;
    $('lag').value=state.lag;
    $('startPause').textContent=state.running?'⏸ Pause':'▶ Start';
    updateTeamButtons();
    renderTags();
    renderEvents();
    updateStatus();
    updateClock();
  }

  function updateClock(){$('clock').textContent=formatTime(nowElapsed())}
  function startTicker(){
    if(tickTimer)clearInterval(tickTimer);
    tickTimer=setInterval(function(){
      updateClock();
      if(state.running&&Math.floor(Date.now()/1000)%10===0)save();
    },100);
  }

  function toggleRun(){
    if(state.running){
      state.elapsedMs=nowElapsed();
      state.running=false;
      state.startedAt=null;
    }else{
      state.running=true;
      state.startedAt=Date.now();
    }
    $('startPause').textContent=state.running?'⏸ Pause':'▶ Start';
    updateStatus();
    save();
  }

  function selectTeam(team){
    state.selectedTeam=team==='opp'?'opp':'our';
    updateTeamButtons();
    renderTags();
    updateStatus();
    save();
  }

  function addTag(code){
    var t=nowElapsed();
    var teamName=selectedTeamName();
    state.events.push({id:state.nextEventId++,code:code,timeMs:t,period:state.period,team:state.selectedTeam,teamName:teamName});
    renderEvents();
    renderTags();
    save();
    toast(code+' · '+teamName);
  }

  function undo(){
    if(!state.events.length){toast('Keine Tags vorhanden');return}
    var removed=state.events.pop();
    renderEvents();
    renderTags();
    save();
    toast('Gelöscht: '+removed.code);
  }

  function togglePeriod(){
    state.period=state.period==='H1'?'H2':'H1';
    $('periodLabel').textContent=periodText();
    $('periodBtn').textContent=state.period==='H1'?'⇄ 2. HZ':'⇄ 1. HZ';
    updateStatus();
    save();
    toast(periodText()+' aktiv');
  }

  function adjustClock(deltaMs){
    var wasRunning=state.running;
    var current=nowElapsed()+deltaMs;
    if(current<0)current=0;
    state.elapsedMs=current;
    state.startedAt=wasRunning?Date.now():null;
    updateClock();
    save();
    toast(deltaMs<0?'1 Sekunde zurück':'1 Sekunde vor');
  }

  function resetAll(){
    if(!confirm('Wirklich neues Spiel starten? Alle bisherigen Tags dieses Spiels werden gelöscht.'))return;
    if(state.running && !confirm('Die Spieluhr läuft noch. Trotzdem alles löschen?'))return;
    state.running=false;
    state.elapsedMs=0;
    state.startedAt=null;
    state.events=[];
    state.nextEventId=1;
    state.period='H1';
    state.selectedTeam='our';
    state.matchName=state.ourTeamName+' - '+state.oppTeamName;
    render();
    save();
    toast('Neues Spiel bereit');
  }

  function applyTags(){
    var raw=$('tagEditor').value.split(',');
    var parts=[];
    var seen={};
    raw.forEach(function(s){
      var t=s.replace(/^\s+|\s+$/g,'');
      var key=t.toLowerCase();
      if(t&&!seen[key]){seen[key]=true;parts.push(t)}
    });
    if(!parts.length){toast('Mindestens ein Tag nötig');return}
    state.tags=parts.slice(0,30);
    renderTags();
    save();
    toast('Tags gespeichert');
  }

  function syncTeamNames(){
    state.ourTeamName=$('ourTeamName').value||'Mein Team';
    state.oppTeamName=$('oppTeamName').value||'Gegner';
    updateTeamButtons();
    updateStatus();
    renderTags();
    save();
  }

  function buildXml(){
    var lead=Math.max(0,parseFloat($('lead').value)||0);
    var lag=Math.max(0,parseFloat($('lag').value)||0);
    var lines=['<?xml version="1.0" encoding="UTF-8"?>','<file>','  <ALL_INSTANCES>'];
    state.events.forEach(function(e){
      var sec=e.timeMs/1000;
      var start=Math.max(0,sec-lead);
      var end=sec+lag;
      var tname=e.teamName||((e.team||'our')==='our'?state.ourTeamName:state.oppTeamName);
      lines.push(
        '    <instance>',
        '      <ID>'+String(e.id)+'</ID>',
        '      <start>'+start.toFixed(3)+'</start>',
        '      <end>'+end.toFixed(3)+'</end>',
        '      <code>'+escapeXml(e.code)+'</code>',
        '      <label>',
        '        <group>Period</group>',
        '        <text>'+escapeXml(e.period==='H2'?'2. HZ':'1. HZ')+'</text>',
        '      </label>',
        '      <label>',
        '        <group>Team</group>',
        '        <text>'+escapeXml(tname)+'</text>',
        '      </label>',
        '    </instance>'
      );
    });
    lines.push('  </ALL_INSTANCES>','  <ROWS>');
    state.tags.forEach(function(code,idx){
      lines.push(
        '    <row>',
        '      <sort_order>'+String(idx+1)+'</sort_order>',
        '      <code>'+escapeXml(code)+'</code>',
        '      <R>49151</R>',
        '      <G>57343</G>',
        '      <B>65535</B>',
        '    </row>'
      );
    });
    lines.push('  </ROWS>','</file>');
    return lines.join('\n');
  }

  function exportXml(){
    save();
    var xml=buildXml();
    var filename=safeName(state.matchName)+'_Sportscode.xml';
    var ua=navigator.userAgent||'';
    var oldIOS=/OS 12_/.test(ua)||/OS 12\b/.test(ua);
    if(!oldIOS&&typeof Blob!=='undefined'&&window.URL&&URL.createObjectURL){
      try{
        var blob=new Blob([xml],{type:'application/xml;charset=utf-8'});
        var url=URL.createObjectURL(blob);
        var a=document.createElement('a');
        a.href=url; a.download=filename;
        document.body.appendChild(a); a.click(); document.body.removeChild(a);
        setTimeout(function(){URL.revokeObjectURL(url)},1000);
        toast('XML erstellt');
        return;
      }catch(e){}
    }
    try{
      var data='data:application/xml;charset=utf-8,'+encodeURIComponent(xml);
      var w=window.open(data,'_blank');
      if(!w)location.href=data;
      toast('XML geöffnet');
    }catch(e){
      showXml();
      toast('XML unten anzeigen/kopieren');
    }
  }

  function showXml(){
    var p=$('xmlPreview');
    p.hidden=false;
    p.value=buildXml();
    p.focus();
    try{p.setSelectionRange(0,0)}catch(e){}
  }

  function copyXml(){
    var xml=buildXml();
    if(navigator.clipboard&&navigator.clipboard.writeText){
      navigator.clipboard.writeText(xml).then(function(){toast('XML kopiert')},function(){fallbackCopy(xml)});
    }else fallbackCopy(xml);
  }

  function fallbackCopy(xml){
    var p=$('xmlPreview');
    p.hidden=false;
    p.value=xml;
    p.focus();
    p.select();
    try{document.execCommand('copy');toast('XML kopiert')}catch(e){toast('XML markieren und kopieren')}
  }

  function bind(){
    $('startPause').addEventListener('click',toggleRun);
    $('periodBtn').addEventListener('click',togglePeriod);
    $('minusSecBtn').addEventListener('click',function(){adjustClock(-1000)});
    $('plusSecBtn').addEventListener('click',function(){adjustClock(1000)});
    $('undoBtn').addEventListener('click',undo);
    $('resetBtn').addEventListener('click',resetAll);
    $('ourTeamBtn').addEventListener('click',function(){selectTeam('our')});
    $('oppTeamBtn').addEventListener('click',function(){selectTeam('opp')});
    $('applyTags').addEventListener('click',applyTags);
    $('exportBtn').addEventListener('click',exportXml);
    $('showXmlBtn').addEventListener('click',showXml);
    $('copyXmlBtn').addEventListener('click',copyXml);
    $('matchName').addEventListener('change',save);
    $('ourTeamName').addEventListener('change',syncTeamNames);
    $('oppTeamName').addEventListener('change',syncTeamNames);
    $('lead').addEventListener('change',save);
    $('lag').addEventListener('change',save);
    window.addEventListener('pagehide',save);
    document.addEventListener('visibilitychange',function(){
      if(document.hidden)save();
      else if(state.running){
        try{
          var x=JSON.parse(localStorage.getItem(STORAGE_KEY)||'{}');
          state.elapsedMs=Number(x.elapsedMs)||state.elapsedMs;
        }catch(e){}
        state.startedAt=Date.now();
        updateClock();
      }
    });
  }

  function registerSW(){
    if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(function(){})}
  }

  load();
  bind();
  render();
  startTicker();
  registerSW();
})();
