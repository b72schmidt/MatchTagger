(function(){
  'use strict';

  var VERSION='3.0';
  var GAME_KEY='matchtagger_v3_game';
  var BOARDS_KEY='matchtagger_v3_boards';
  var PREFS_KEY='matchtagger_v3_prefs';
  var V2_KEY='matchtagger_v2_state';
  var screens=['setupScreen','boardScreen','liveScreen','summaryScreen','backupScreen'];
  var tickTimer=null;
  var toastTimer=null;
  var editorMode='edit';
  var editorBoardId=null;
  var returnScreen='setupScreen';
  var game=null;
  var boards=[];
  var prefs={teamA:'',venue:'home',format:'2x45',boardId:''};

  var DEFAULT_BOARDS=[
    {id:'standard',name:'Standard Spiel',tags:[
      {name:'Ballgewinn',lead:5,lag:5},{name:'Ballverlust',lead:5,lag:5},{name:'Schuss',lead:8,lag:5},{name:'Tor',lead:15,lag:10},
      {name:'Chance',lead:10,lag:5},{name:'Pressing',lead:5,lag:10},{name:'Konter',lead:8,lag:10},{name:'Flanke',lead:5,lag:7},
      {name:'Ecke',lead:5,lag:10},{name:'Freistoß',lead:5,lag:10},{name:'Foul',lead:5,lag:5},{name:'Standard',lead:8,lag:10}
    ]},
    {id:'offense',name:'Offensivanalyse',tags:[
      {name:'Ballbesitzaufbau',lead:10,lag:10},{name:'Durchbruch',lead:10,lag:8},{name:'Chance',lead:12,lag:8},{name:'Schuss',lead:10,lag:5},{name:'Tor',lead:15,lag:10},
      {name:'Flanke',lead:8,lag:8},{name:'Dribbling',lead:5,lag:5},{name:'Tiefenlauf',lead:8,lag:8},{name:'Konter',lead:10,lag:10},{name:'Ballverlust',lead:5,lag:8}
    ]},
    {id:'defense',name:'Defensivanalyse',tags:[
      {name:'Pressing',lead:8,lag:12},{name:'Ballgewinn',lead:8,lag:8},{name:'Zweikampf gewonnen',lead:5,lag:5},{name:'Zweikampf verloren',lead:5,lag:5},
      {name:'Gegner Chance',lead:10,lag:8},{name:'Gegner Schuss',lead:8,lag:5},{name:'Block',lead:5,lag:5},{name:'Klärung',lead:5,lag:5},{name:'Defensives Umschalten',lead:8,lag:12}
    ]},
    {id:'pressing',name:'Pressing',tags:[
      {name:'Pressing Start',lead:5,lag:15},{name:'Pressing erfolgreich',lead:8,lag:8},{name:'Pressing überspielt',lead:8,lag:10},{name:'Ballgewinn hoch',lead:10,lag:8},{name:'Rückpass erzwungen',lead:8,lag:8},{name:'Gegner langer Ball',lead:8,lag:8}
    ]},
    {id:'setpieces',name:'Standards',tags:[
      {name:'Ecke für',lead:8,lag:12},{name:'Ecke gegen',lead:8,lag:12},{name:'Freistoß für',lead:8,lag:12},{name:'Freistoß gegen',lead:8,lag:12},{name:'Einwurf offensiv',lead:5,lag:10},{name:'Einwurf defensiv',lead:5,lag:10},{name:'Elfmeter',lead:15,lag:10}
    ]},
    {id:'player',name:'Spielerbeobachtung',tags:[
      {name:'Ballaktion +',lead:5,lag:5},{name:'Ballaktion -',lead:5,lag:5},{name:'Pass +',lead:5,lag:5},{name:'Pass -',lead:5,lag:5},{name:'Zweikampf +',lead:5,lag:5},{name:'Zweikampf -',lead:5,lag:5},{name:'Laufweg',lead:8,lag:8},{name:'Abschluss',lead:8,lag:5}
    ]},
    {id:'goalkeeper',name:'Torwart',tags:[
      {name:'Parade',lead:8,lag:8},{name:'Gegentor',lead:15,lag:10},{name:'Flanke gefangen',lead:8,lag:6},{name:'Flanke abgewehrt',lead:8,lag:6},{name:'Eröffnung kurz',lead:8,lag:8},{name:'Eröffnung lang',lead:8,lag:8},{name:'1 gegen 1',lead:10,lag:8},{name:'Rückpass',lead:5,lag:7}
    ]},
    {id:'training',name:'Training',tags:[
      {name:'Gute Aktion',lead:5,lag:5},{name:'Korrektur',lead:5,lag:8},{name:'Coachingpunkt',lead:5,lag:10},{name:'Intensität hoch',lead:5,lag:10},{name:'Intensität niedrig',lead:5,lag:10},{name:'Übungsunterbrechung',lead:5,lag:5}
    ]}
  ];

  function $(id){return document.getElementById(id)}
  function clone(obj){return JSON.parse(JSON.stringify(obj))}
  function trim(s){return String(s==null?'':s).replace(/^\s+|\s+$/g,'')}
  function pad(n){return n<10?'0'+n:String(n)}
  function clamp(n,min,max){n=Number(n);if(isNaN(n))n=min;return Math.max(min,Math.min(max,n))}
  function uid(prefix){return (prefix||'id')+'_'+Date.now()+'_'+Math.floor(Math.random()*1000000)}
  function todayISO(){var d=new Date();return d.getFullYear()+'-'+pad(d.getMonth()+1)+'-'+pad(d.getDate())}
  function formatDate(iso){var p=String(iso||'').split('-');if(p.length!==3)return iso||'';return p[2]+'.'+p[1]+'.'+p[0]}
  function formatClock(ms,tenths){var total=Math.max(0,Number(ms)||0)/1000;var m=Math.floor(total/60);var s=total-m*60;if(tenths!==false)return pad(m)+':'+(s<10?'0':'')+s.toFixed(1);return pad(m)+':'+pad(Math.floor(s))}
  function formatSecondsWindow(v){var n=Number(v)||0;return (Math.round(n*10)/10).toString().replace('.',',')+'s'}
  function escapeXml(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&apos;')}
  function escapeHtml(s){var d=document.createElement('div');d.textContent=String(s==null?'':s);return d.innerHTML}
  function safeName(s){return String(s||'MatchTagger').replace(/[^a-zA-Z0-9äöüÄÖÜß_-]+/g,'_').replace(/^_+|_+$/g,'')||'MatchTagger'}
  function toast(msg){var el=$('toast');el.textContent=msg;el.className='toast show';if(toastTimer)clearTimeout(toastTimer);toastTimer=setTimeout(function(){el.className='toast'},1500)}
  function showScreen(id){for(var i=0;i<screens.length;i++)$(screens[i]).hidden=screens[i]!==id;window.scrollTo(0,0)}

  function normalizeTag(t){
    if(typeof t==='string')return {name:t,lead:5,lag:5};
    return {name:trim(t&&t.name)||'Tag',lead:clamp(t&&t.lead,0,120),lag:clamp(t&&t.lag,0,120)};
  }
  function normalizeBoard(b,index){
    var tags=[];var raw=(b&&Array.isArray(b.tags))?b.tags:[];
    for(var i=0;i<raw.length&&i<40;i++)tags.push(normalizeTag(raw[i]));
    if(!tags.length)tags=[{name:'Tag',lead:5,lag:5}];
    return {id:trim(b&&b.id)||uid('board'),name:trim(b&&b.name)||('Board '+(index+1)),tags:tags};
  }
  function saveBoards(){try{localStorage.setItem(BOARDS_KEY,JSON.stringify(boards))}catch(e){}}
  function loadBoards(){
    try{
      var raw=localStorage.getItem(BOARDS_KEY);
      if(raw){var parsed=JSON.parse(raw);if(Array.isArray(parsed)&&parsed.length){boards=[];for(var i=0;i<parsed.length;i++)boards.push(normalizeBoard(parsed[i],i));return}}
    }catch(e){}
    boards=clone(DEFAULT_BOARDS);saveBoards();
  }
  function loadPrefs(){
    try{var raw=localStorage.getItem(PREFS_KEY);if(raw){var p=JSON.parse(raw);prefs.teamA=trim(p.teamA);prefs.venue=p.venue||'home';prefs.format=p.format||'2x45';prefs.boardId=p.boardId||''}}catch(e){}
  }
  function savePrefs(){try{localStorage.setItem(PREFS_KEY,JSON.stringify(prefs))}catch(e){}}
  function getBoard(id){for(var i=0;i<boards.length;i++)if(boards[i].id===id)return boards[i];return boards[0]||null}
  function uniqueBoardName(base){var name=base;var n=2;var used={};for(var i=0;i<boards.length;i++)used[boards[i].name.toLowerCase()]=true;while(used[name.toLowerCase()]){name=base+' '+n;n++}return name}

  function periodLabel(periodIndex,periodCount){return periodCount===2?(periodIndex+'. HZ'):('Abschnitt '+periodIndex+'/'+periodCount)}
  function formatLabel(periodCount,minutesPerPeriod){return periodCount+' × '+(Number(minutesPerPeriod)%1===0?String(minutesPerPeriod):String(minutesPerPeriod).replace('.',','))+' Min.'}
  function parseFormat(){
    var value=$('formatSelect').value;
    if(value==='custom')return {periodCount:Math.round(clamp($('customPeriods').value,1,8)),minutesPerPeriod:clamp($('customMinutes').value,1,120),preset:'custom'};
    var m=value.match(/^(\d+)x(\d+)$/);return {periodCount:Number(m[1]),minutesPerPeriod:Number(m[2]),preset:value};
  }
  function updateFormatUI(){
    var custom=$('formatSelect').value==='custom';$('customFormat').hidden=!custom;var f=parseFormat();$('formatHint').textContent='Gesamte reguläre Spielzeit: '+(f.periodCount*f.minutesPerPeriod)+' Minuten · '+formatLabel(f.periodCount,f.minutesPerPeriod);
  }

  function renderBoardSelect(selectedId){
    var sel=$('boardSelect');sel.innerHTML='';
    for(var i=0;i<boards.length;i++){var o=document.createElement('option');o.value=boards[i].id;o.textContent=boards[i].name;sel.appendChild(o)}
    var wanted=selectedId||prefs.boardId;var found=false;
    if(wanted){for(var j=0;j<boards.length;j++){if(boards[j].id===wanted){found=true;break}}}
    if(found)sel.value=wanted;else if(boards[0])sel.value=boards[0].id;
    $('boardCountBadge').textContent=boards.length+' '+(boards.length===1?'Board':'Boards');renderBoardPreview();
  }
  function renderBoardPreview(){
    var b=getBoard($('boardSelect').value);var wrap=$('boardPreview');wrap.innerHTML='';if(!b)return;
    for(var i=0;i<b.tags.length;i++){var s=document.createElement('span');s.className='board-chip';s.innerHTML=escapeHtml(b.tags[i].name)+' <small>−'+formatSecondsWindow(b.tags[i].lead)+' / +'+formatSecondsWindow(b.tags[i].lag)+'</small>';wrap.appendChild(s)}
  }
  function renderSetup(){
    $('setupDate').value=todayISO();$('setupMatchName').value='';$('setupTeamA').value=prefs.teamA||'';$('setupTeamB').value='';$('setupCompetition').value='';$('setupVenue').value=prefs.venue||'home';$('formatSelect').value=prefs.format||'2x45';if($('formatSelect').value!==prefs.format)$('formatSelect').value='2x45';updateFormatUI();renderBoardSelect(prefs.boardId);renderResumeCard();$('setupError').textContent='';showScreen('setupScreen');
  }
  function renderResumeCard(){
    var card=$('resumeCard');if(!game){card.hidden=true;return}card.hidden=false;
    $('resumeTitle').textContent=game.teamA+' – '+game.teamB;
    var status=game.finished?'beendet':'unbeendet';var count=game.events?game.events.length:0;var elapsed=currentDisplayClockMs(false);
    $('resumeMeta').textContent=formatDate(game.date)+' · '+status+' · '+periodLabel(game.currentPeriod,game.periodCount)+' · '+formatClock(elapsed,false)+' · '+count+' Tags';
    $('resumeBtn').hidden=!!game.finished;$('resumeSummaryBtn').textContent=game.finished?'Zusammenfassung öffnen':'Zusammenfassung';
  }

  function validateSetup(){
    var teamA=trim($('setupTeamA').value),teamB=trim($('setupTeamB').value),date=$('setupDate').value,board=getBoard($('boardSelect').value),f=parseFormat();
    if(!date)return 'Bitte ein Datum auswählen.';if(!teamA)return 'Bitte Team A eintragen.';if(!teamB)return 'Bitte Team B eintragen.';if(teamA.toLowerCase()===teamB.toLowerCase())return 'Team A und Team B sollten unterschiedlich benannt sein.';if(!board)return 'Bitte ein Code-Board auswählen.';if(f.periodCount<1||f.minutesPerPeriod<=0)return 'Bitte ein gültiges Spielformat auswählen.';return '';
  }
  function createGameFromSetup(){
    var err=validateSetup();$('setupError').textContent=err;if(err)return;
    if(game&&!game.finished&&game.events&&game.events.length){if(!confirm('Es gibt noch ein gespeichertes Spiel. Neues Spiel starten und das alte verwerfen?'))return}
    var f=parseFormat();var b=getBoard($('boardSelect').value);var teamA=trim($('setupTeamA').value),teamB=trim($('setupTeamB').value);var customName=trim($('setupMatchName').value);
    game={
      version:VERSION,id:uid('game'),date:$('setupDate').value,teamA:teamA,teamB:teamB,matchName:customName||teamA+' – '+teamB,
      competition:trim($('setupCompetition').value),venue:$('setupVenue').value,periodCount:f.periodCount,minutesPerPeriod:f.minutesPerPeriod,formatPreset:f.preset,
      boardId:b.id,boardName:b.name,boardTags:clone(b.tags),selectedTeam:'A',currentPeriod:1,running:false,timelineElapsedMs:0,periodElapsedMs:0,startedAt:null,
      events:[],nextEventId:1,finished:false,createdAt:Date.now(),updatedAt:Date.now(),wasRunning:false
    };
    prefs.teamA=teamA;prefs.venue=game.venue;prefs.format=f.preset;prefs.boardId=b.id;savePrefs();saveGame();renderLive();showScreen('liveScreen');toast('Spiel bereit');
  }

  function snapshotGame(){
    if(!game)return null;var copy=clone(game);copy.timelineElapsedMs=currentTimelineMs();copy.periodElapsedMs=currentPeriodElapsedMs();copy.updatedAt=Date.now();copy.wasRunning=!!game.running;copy.running=false;copy.startedAt=null;return copy;
  }
  function saveGame(){if(!game)return;try{localStorage.setItem(GAME_KEY,JSON.stringify(snapshotGame()))}catch(e){}}
  function loadGame(){
    try{var raw=localStorage.getItem(GAME_KEY);if(raw){game=JSON.parse(raw);normalizeGame();return}}
    catch(e){}
    migrateV2();
  }
  function normalizeGame(){
    if(!game)return;game.periodCount=Math.round(clamp(game.periodCount,1,8));game.minutesPerPeriod=clamp(game.minutesPerPeriod,1,120);game.currentPeriod=Math.round(clamp(game.currentPeriod,1,game.periodCount));game.timelineElapsedMs=Number(game.timelineElapsedMs)||0;game.periodElapsedMs=Number(game.periodElapsedMs)||0;game.startedAt=null;game.running=false;game.wasRunning=!!game.wasRunning;game.events=Array.isArray(game.events)?game.events:[];game.nextEventId=Number(game.nextEventId)||1;game.boardTags=Array.isArray(game.boardTags)?game.boardTags.map(normalizeTag):[];if(!game.boardTags.length){var b=getBoard(game.boardId);game.boardTags=b?clone(b.tags):clone(DEFAULT_BOARDS[0].tags)}if(!game.boardName){var bb=getBoard(game.boardId);game.boardName=bb?bb.name:'Code-Board'}if(!game.selectedTeam)game.selectedTeam='A';if(typeof game.finished!=='boolean')game.finished=false;
    var maxId=0;for(var i=0;i<game.events.length;i++){var e=game.events[i];if(Number(e.id)>maxId)maxId=Number(e.id);if(e.timelineMs==null)e.timelineMs=Number(e.timeMs)||0;if(e.matchClockMs==null)e.matchClockMs=e.timelineMs;if(!e.periodIndex)e.periodIndex=(e.period==='H2'?2:1);if(!e.team)e.team='A';if(e.lead==null)e.lead=5;if(e.lag==null)e.lag=5}if(game.nextEventId<=maxId)game.nextEventId=maxId+1;
  }
  function migrateV2(){
    try{var raw=localStorage.getItem(V2_KEY);if(!raw)return;var old=JSON.parse(raw);if(!old.events||!old.events.length)return;var our=old.ourTeamName||'Mein Team',opp=old.oppTeamName||'Gegner';game={version:VERSION,id:uid('migrated'),date:todayISO(),teamA:our,teamB:opp,matchName:old.matchName||our+' – '+opp,competition:'',venue:'neutral',periodCount:2,minutesPerPeriod:45,formatPreset:'2x45',boardId:'standard',boardName:'Migriert aus V2',boardTags:(old.tags||[]).map(function(n){return {name:n,lead:Number(old.lead)||5,lag:Number(old.lag)||5};}),selectedTeam:'A',currentPeriod:old.period==='H2'?2:1,running:false,timelineElapsedMs:Number(old.elapsedMs)||0,periodElapsedMs:old.period==='H2'?Math.max(0,(Number(old.elapsedMs)||0)-45*60000):(Number(old.elapsedMs)||0),startedAt:null,events:[],nextEventId:1,finished:false,createdAt:Date.now(),updatedAt:Date.now(),wasRunning:false};
      for(var i=0;i<old.events.length;i++){var e=old.events[i];game.events.push({id:i+1,code:e.code,timelineMs:Number(e.timeMs)||0,matchClockMs:Number(e.timeMs)||0,periodIndex:e.period==='H2'?2:1,team:(e.team==='opp'?'B':'A'),teamName:e.teamName||((e.team==='opp')?opp:our),lead:Number(old.lead)||5,lag:Number(old.lag)||5});}game.nextEventId=game.events.length+1;saveGame();
    }catch(e){}
  }
  function clearGame(){game=null;try{localStorage.removeItem(GAME_KEY)}catch(e){}}

  function currentTimelineMs(){return game?game.timelineElapsedMs+(game.running&&game.startedAt?Date.now()-game.startedAt:0):0}
  function currentPeriodElapsedMs(){return game?game.periodElapsedMs+(game.running&&game.startedAt?Date.now()-game.startedAt:0):0}
  function currentDisplayClockMs(includeRunning){if(!game)return 0;var local=includeRunning===false?game.periodElapsedMs:currentPeriodElapsedMs();return ((game.currentPeriod-1)*game.minutesPerPeriod*60000)+local}
  function targetDisplayClockMs(){return game?game.currentPeriod*game.minutesPerPeriod*60000:0}
  function selectedTeamName(){return game&&game.selectedTeam==='B'?game.teamB:game.teamA}
  function updateNetwork(){var online=navigator.onLine!==false;$('networkBadge').textContent=online?'ONLINE':'OFFLINE';$('networkBadge').className='network-badge'+(online?'':' offline')}

  function renderLive(){
    if(!game)return;showScreen('liveScreen');$('liveDate').textContent=formatDate(game.date);$('liveMatchName').textContent=game.teamA+' – '+game.teamB;$('liveCompetition').textContent=game.competition||formatLabel(game.periodCount,game.minutesPerPeriod);$('teamABtn').textContent=game.teamA.toUpperCase();$('teamBBtn').textContent=game.teamB.toUpperCase();$('liveBoardName').textContent=game.boardName;$('startPauseBtn').textContent=game.running?'⏸ Pause':'▶ Start';updateTeamButtons();renderTags();renderEvents();updateLiveClock();updateLiveStatus();
  }
  function updateTeamButtons(){$('teamABtn').className='team-btn'+(game.selectedTeam==='A'?' active':'');$('teamBBtn').className='team-btn'+(game.selectedTeam==='B'?' active':'')}
  function countsForSelectedTeam(){var c={};if(!game)return c;for(var i=0;i<game.events.length;i++){var e=game.events[i];if(e.team===game.selectedTeam)c[e.code]=(c[e.code]||0)+1}return c}
  function renderTags(){
    var grid=$('tagGrid');grid.innerHTML='';var counts=countsForSelectedTeam();for(var i=0;i<game.boardTags.length;i++)(function(tag){var b=document.createElement('button');b.type='button';b.className='tag-button';var label=document.createElement('span');label.className='tag-label';label.textContent=tag.name;var win=document.createElement('span');win.className='tag-window';win.textContent='−'+formatSecondsWindow(tag.lead)+' / +'+formatSecondsWindow(tag.lag);var count=document.createElement('span');count.className='tag-count';count.textContent=String(counts[tag.name]||0);b.appendChild(label);b.appendChild(win);b.appendChild(count);b.addEventListener('click',function(){addTag(tag)});grid.appendChild(b)})(game.boardTags[i]);$('liveEventCount').textContent=game.events.length+' '+(game.events.length===1?'Tag':'Tags');
  }
  function renderEvents(){
    var list=$('eventList');$('recentCountBadge').textContent=String(game.events.length);if(!game.events.length){list.innerHTML='<div class="empty">Noch keine Tags.</div>';return}var html='';for(var i=game.events.length-1;i>=Math.max(0,game.events.length-30);i--){var e=game.events[i];html+='<div class="event-row"><div class="event-time">'+formatClock(e.matchClockMs,true)+'</div><div class="event-main"><div class="event-name">'+escapeHtml(e.code)+'</div><div class="event-team">'+escapeHtml(e.teamName||'')+'</div></div><div class="event-period">'+escapeHtml(periodLabel(e.periodIndex,game.periodCount).replace('Abschnitt ','A'))+'</div></div>'}list.innerHTML=html;
  }
  function updateLiveClock(){
    if(!game)return;$('livePeriod').textContent=periodLabel(game.currentPeriod,game.periodCount);$('liveClock').textContent=formatClock(currentDisplayClockMs(),true);$('liveTarget').textContent='/ '+formatClock(targetDisplayClockMs(),false);var reached=currentDisplayClockMs()>=targetDisplayClockMs();$('periodReached').hidden=!reached;$('nextPeriodBtn').disabled=game.currentPeriod>=game.periodCount;$('nextPeriodBtn').textContent=game.currentPeriod>=game.periodCount?'Letzter Abschnitt':'Nächster Abschnitt';
  }
  function updateLiveStatus(){var status=game.running?'LÄUFT':'PAUSE';$('liveStatus').textContent=status+' · '+periodLabel(game.currentPeriod,game.periodCount)+' · '+selectedTeamName();$('liveStatus').className='status-line'+(game.running?' running':'')}
  function startTicker(){if(tickTimer)clearInterval(tickTimer);tickTimer=setInterval(function(){if(game&&$('liveScreen').hidden===false){updateLiveClock();if(game.running&&Math.floor(Date.now()/1000)%5===0)saveGame()}},100)}
  function toggleRun(){if(!game||game.finished)return;if(game.running){var delta=game.startedAt?Date.now()-game.startedAt:0;game.timelineElapsedMs+=delta;game.periodElapsedMs+=delta;game.running=false;game.startedAt=null}else{game.running=true;game.startedAt=Date.now()}$('startPauseBtn').textContent=game.running?'⏸ Pause':'▶ Start';updateLiveStatus();updateLiveClock();saveGame()}
  function selectTeam(team){game.selectedTeam=team==='B'?'B':'A';updateTeamButtons();renderTags();updateLiveStatus();saveGame()}
  function addTag(tag){if(!game||game.finished)return;var timeline=currentTimelineMs();var matchClock=currentDisplayClockMs();game.events.push({id:game.nextEventId++,code:tag.name,timelineMs:timeline,matchClockMs:matchClock,periodIndex:game.currentPeriod,team:game.selectedTeam,teamName:selectedTeamName(),lead:Number(tag.lead)||0,lag:Number(tag.lag)||0});renderEvents();renderTags();saveGame();toast(tag.name+' · '+selectedTeamName())}
  function undoEvent(){if(!game.events.length){toast('Keine Tags vorhanden');return}var e=game.events.pop();renderEvents();renderTags();saveGame();toast('Gelöscht: '+e.code)}
  function adjustClock(delta){if(!game)return;var was=game.running;if(was){var d=Date.now()-game.startedAt;game.timelineElapsedMs+=d;game.periodElapsedMs+=d;game.startedAt=Date.now()}game.timelineElapsedMs=Math.max(0,game.timelineElapsedMs+delta);game.periodElapsedMs=Math.max(0,game.periodElapsedMs+delta);updateLiveClock();saveGame();toast(delta<0?'1 Sekunde zurück':'1 Sekunde vor')}
  function nextPeriod(){if(!game||game.currentPeriod>=game.periodCount)return;if(game.running){if(!confirm('Die Uhr läuft noch. Pausieren und zum nächsten Abschnitt wechseln?'))return;toggleRun()}if(!confirm(periodLabel(game.currentPeriod,game.periodCount)+' beenden und '+periodLabel(game.currentPeriod+1,game.periodCount)+' vorbereiten?'))return;game.currentPeriod++;game.periodElapsedMs=0;game.startedAt=null;game.running=false;updateLiveClock();updateLiveStatus();saveGame();toast(periodLabel(game.currentPeriod,game.periodCount)+' bereit')}
  function finishGame(){if(!game)return;if(game.running){if(!confirm('Die Uhr läuft noch. Spiel jetzt stoppen und beenden?'))return;toggleRun()}if(!confirm('Spiel beenden und Zusammenfassung öffnen?'))return;game.finished=true;game.wasRunning=false;saveGame();renderSummary();showScreen('summaryScreen')}

  function renderSummary(){
    if(!game)return;$('summaryTitle').textContent=game.teamA+' – '+game.teamB;var meta=[formatDate(game.date),game.competition,game.matchName!==game.teamA+' – '+game.teamB?game.matchName:''].filter(function(x){return !!x});$('summaryMeta').textContent=meta.join(' · ');$('summaryCount').textContent=String(game.events.length);$('summaryDuration').textContent=formatClock(currentDisplayClockMs(false),false);$('summaryPeriods').textContent=formatLabel(game.periodCount,game.minutesPerPeriod);$('summaryBoard').textContent=game.boardName;$('summaryTeamAHead').textContent=game.teamA;$('summaryTeamBHead').textContent=game.teamB;
    var order=[];var seen={};for(var i=0;i<game.boardTags.length;i++){order.push(game.boardTags[i].name);seen[game.boardTags[i].name]=true}for(var j=0;j<game.events.length;j++){if(!seen[game.events[j].code]){seen[game.events[j].code]=true;order.push(game.events[j].code)}}var tbody=$('summaryTableBody');var html='';for(var k=0;k<order.length;k++){var code=order[k],a=0,b=0;for(var n=0;n<game.events.length;n++){var e=game.events[n];if(e.code===code){if(e.team==='B')b++;else a++}}html+='<tr><td>'+escapeHtml(code)+'</td><td>'+a+'</td><td>'+b+'</td><td><strong>'+(a+b)+'</strong></td></tr>'}tbody.innerHTML=html||'<tr><td colspan="4">Keine Tags vorhanden.</td></tr>';
  }

  function buildXml(){
    if(!game)return '';var lines=['<?xml version="1.0" encoding="UTF-8"?>','<file>','  <ALL_INSTANCES>'];for(var i=0;i<game.events.length;i++){var e=game.events[i],sec=(Number(e.timelineMs)||0)/1000,start=Math.max(0,sec-(Number(e.lead)||0)),end=sec+(Number(e.lag)||0);lines.push('    <instance>','      <ID>'+String(e.id)+'</ID>','      <start>'+start.toFixed(3)+'</start>','      <end>'+end.toFixed(3)+'</end>','      <code>'+escapeXml(e.code)+'</code>','      <label>','        <group>Period</group>','        <text>'+escapeXml(periodLabel(e.periodIndex,game.periodCount))+'</text>','      </label>','      <label>','        <group>Team</group>','        <text>'+escapeXml(e.teamName||'')+'</text>','      </label>','      <label>','        <group>Match Clock</group>','        <text>'+escapeXml(formatClock(e.matchClockMs,true))+'</text>','      </label>','    </instance>')}
    lines.push('  </ALL_INSTANCES>','  <ROWS>');for(var j=0;j<game.boardTags.length;j++){lines.push('    <row>','      <sort_order>'+String(j+1)+'</sort_order>','      <code>'+escapeXml(game.boardTags[j].name)+'</code>','      <R>49151</R>','      <G>57343</G>','      <B>65535</B>','    </row>')}lines.push('  </ROWS>','</file>');return lines.join('\n');
  }
  function exportText(text,filename,mime,previewId){
    var ua=navigator.userAgent||'';var oldIOS=/OS 12_/.test(ua)||/OS 12\b/.test(ua);if(!oldIOS&&typeof Blob!=='undefined'&&window.URL&&URL.createObjectURL){try{var blob=new Blob([text],{type:mime+';charset=utf-8'});var url=URL.createObjectURL(blob);var a=document.createElement('a');a.href=url;a.download=filename;document.body.appendChild(a);a.click();document.body.removeChild(a);setTimeout(function(){URL.revokeObjectURL(url)},1000);toast('Datei erstellt');return true}catch(e){}}
    try{var data='data:'+mime+';charset=utf-8,'+encodeURIComponent(text);var w=window.open(data,'_blank');if(!w)location.href=data;toast('Datei geöffnet');return true}catch(err){}
    if(previewId){var p=$(previewId);p.hidden=false;p.value=text;p.focus();try{p.select()}catch(e2){}}toast('Inhalt zum Kopieren angezeigt');return false;
  }
  function showXml(){var p=$('xmlPreview');p.hidden=false;p.value=buildXml();p.focus();try{p.setSelectionRange(0,0)}catch(e){}}
  function copyText(text,previewId){if(navigator.clipboard&&navigator.clipboard.writeText){navigator.clipboard.writeText(text).then(function(){toast('Kopiert')},function(){fallbackCopy(text,previewId)})}else fallbackCopy(text,previewId)}
  function fallbackCopy(text,previewId){var p=$(previewId);p.hidden=false;p.value=text;p.focus();p.select();try{document.execCommand('copy');toast('Kopiert')}catch(e){toast('Bitte markieren und kopieren')}}
  function exportXml(){saveGame();exportText(buildXml(),safeName(game.matchName)+'_'+game.date+'_Sportscode.xml','application/xml','xmlPreview')}

  function openBoardEditor(mode){
    editorMode=mode;var selected=getBoard($('boardSelect').value);var b;if(mode==='new'){b={id:uid('board'),name:'Neues Board',tags:[{name:'Tag 1',lead:5,lag:5}]} ;editorBoardId=b.id;$('deleteBoardBtn').hidden=true;$('boardEditorHeading').textContent='Neues Board'}else if(mode==='duplicate'){b=clone(selected);b.id=uid('board');b.name=uniqueBoardName(selected.name+' Kopie');editorBoardId=b.id;$('deleteBoardBtn').hidden=true;$('boardEditorHeading').textContent='Board duplizieren'}else{b=clone(selected);editorBoardId=b.id;$('deleteBoardBtn').hidden=boards.length<=1;$('boardEditorHeading').textContent='Board bearbeiten'}
    $('boardNameInput').value=b.name;$('boardTagRows').innerHTML='';for(var i=0;i<b.tags.length;i++)addBoardTagRow(b.tags[i]);$('boardError').textContent='';showScreen('boardScreen');
  }
  function addBoardTagRow(tag){
    tag=normalizeTag(tag);var row=document.createElement('div');row.className='board-tag-row';var name=document.createElement('input');name.type='text';name.className='edit-tag-name';name.value=tag.name;name.setAttribute('aria-label','Code');var lead=document.createElement('input');lead.type='number';lead.inputMode='decimal';lead.min='0';lead.max='120';lead.step='0.5';lead.className='edit-tag-lead';lead.value=tag.lead;lead.setAttribute('aria-label','Vorlauf in Sekunden');var lag=document.createElement('input');lag.type='number';lag.inputMode='decimal';lag.min='0';lag.max='120';lag.step='0.5';lag.className='edit-tag-lag';lag.value=tag.lag;lag.setAttribute('aria-label','Nachlauf in Sekunden');var del=document.createElement('button');del.type='button';del.className='remove-tag-btn';del.textContent='×';del.setAttribute('aria-label','Code löschen');del.addEventListener('click',function(){if($('boardTagRows').children.length<=1){toast('Mindestens ein Code nötig');return}row.parentNode.removeChild(row)});row.appendChild(name);row.appendChild(lead);row.appendChild(lag);row.appendChild(del);$('boardTagRows').appendChild(row);
  }
  function readEditorBoard(){
    var name=trim($('boardNameInput').value);if(!name)return {error:'Bitte einen Board-Namen eintragen.'};var rows=$('boardTagRows').children,tags=[],seen={};for(var i=0;i<rows.length;i++){var code=trim(rows[i].querySelector('.edit-tag-name').value);if(!code)continue;var key=code.toLowerCase();if(seen[key])return {error:'Der Code „'+code+'“ ist doppelt vorhanden.'};seen[key]=true;tags.push({name:code,lead:clamp(rows[i].querySelector('.edit-tag-lead').value,0,120),lag:clamp(rows[i].querySelector('.edit-tag-lag').value,0,120)})}if(!tags.length)return {error:'Mindestens ein Code ist erforderlich.'};if(tags.length>40)return {error:'Maximal 40 Codes pro Board.'};return {board:{id:editorBoardId,name:name,tags:tags}};
  }
  function saveBoardEditor(){var r=readEditorBoard();$('boardError').textContent=r.error||'';if(r.error)return;var b=r.board;if(editorMode==='edit'){for(var i=0;i<boards.length;i++)if(boards[i].id===editorBoardId){boards[i]=b;break}}else boards.push(b);saveBoards();renderBoardSelect(b.id);prefs.boardId=b.id;savePrefs();showScreen('setupScreen');toast('Board gespeichert')}
  function deleteBoardEditor(){if(boards.length<=1)return;if(!confirm('Dieses Code-Board wirklich löschen?'))return;boards=boards.filter(function(b){return b.id!==editorBoardId});saveBoards();renderBoardSelect(boards[0].id);showScreen('setupScreen');toast('Board gelöscht')}

  function boardBackupJson(){return JSON.stringify({matchTagger:'boards-backup',version:VERSION,exportedAt:new Date().toISOString(),boards:boards},null,2)}
  function exportBoards(){var txt=boardBackupJson();var ok=exportText(txt,'MatchTagger_CodeBoards_'+todayISO()+'.json','application/json','backupPreview');if(!ok){$('backupPreview').value=txt;returnScreen='setupScreen';showScreen('backupScreen')}}
  function importBoardsFile(file){if(!file)return;var reader=new FileReader();reader.onload=function(){try{var data=JSON.parse(String(reader.result||''));var list=Array.isArray(data)?data:data.boards;if(!Array.isArray(list)||!list.length)throw new Error('Keine Boards');var imported=[];for(var i=0;i<list.length&&i<50;i++)imported.push(normalizeBoard(list[i],i));if(!confirm(imported.length+' Code-Boards importieren? Die aktuellen Boards werden ersetzt.'))return;boards=imported;saveBoards();renderBoardSelect(boards[0].id);toast('Code-Boards importiert')}catch(e){toast('Ungültige Board-Sicherung')}};reader.readAsText(file)}

  function resumeGame(){if(!game)return;game.finished=false;game.running=false;game.startedAt=null;game.wasRunning=false;renderLive();showScreen('liveScreen');saveGame();toast('Spiel wiederhergestellt · Uhr pausiert')}
  function openSavedSummary(){if(!game)return;renderSummary();showScreen('summaryScreen')}
  function discardSaved(){if(!game)return;if(!confirm('Gespeichertes Spiel wirklich verwerfen?'))return;clearGame();renderSetup();toast('Gespeichertes Spiel verworfen')}
  function backToLive(){if(!game)return;game.finished=false;saveGame();renderLive();showScreen('liveScreen')}
  function newGameAfterSummary(){if(!confirm('Dieses Spiel abschließen und ein neues Spiel vorbereiten?'))return;clearGame();renderSetup()}

  function bind(){
    $('formatSelect').addEventListener('change',updateFormatUI);$('customPeriods').addEventListener('input',updateFormatUI);$('customMinutes').addEventListener('input',updateFormatUI);$('boardSelect').addEventListener('change',renderBoardPreview);$('startGameBtn').addEventListener('click',createGameFromSetup);
    $('editBoardBtn').addEventListener('click',function(){openBoardEditor('edit')});$('duplicateBoardBtn').addEventListener('click',function(){openBoardEditor('duplicate')});$('newBoardBtn').addEventListener('click',function(){openBoardEditor('new')});$('cancelBoardBtn').addEventListener('click',function(){showScreen('setupScreen')});$('addBoardTagBtn').addEventListener('click',function(){addBoardTagRow({name:'',lead:5,lag:5})});$('saveBoardBtn').addEventListener('click',saveBoardEditor);$('deleteBoardBtn').addEventListener('click',deleteBoardEditor);
    $('exportBoardsBtn').addEventListener('click',exportBoards);$('importBoardsBtn').addEventListener('click',function(){$('importBoardsFile').click()});$('importBoardsFile').addEventListener('change',function(){if(this.files&&this.files[0])importBoardsFile(this.files[0]);this.value=''});$('closeBackupBtn').addEventListener('click',function(){showScreen(returnScreen)});$('copyBackupBtn').addEventListener('click',function(){copyText($('backupPreview').value,'backupPreview')});
    $('startPauseBtn').addEventListener('click',toggleRun);$('nextPeriodBtn').addEventListener('click',nextPeriod);$('minusSecondBtn').addEventListener('click',function(){adjustClock(-1000)});$('plusSecondBtn').addEventListener('click',function(){adjustClock(1000)});$('undoEventBtn').addEventListener('click',undoEvent);$('finishGameBtn').addEventListener('click',finishGame);$('teamABtn').addEventListener('click',function(){selectTeam('A')});$('teamBBtn').addEventListener('click',function(){selectTeam('B')});
    $('resumeBtn').addEventListener('click',resumeGame);$('resumeSummaryBtn').addEventListener('click',openSavedSummary);$('discardResumeBtn').addEventListener('click',discardSaved);
    $('exportXmlBtn').addEventListener('click',exportXml);$('showXmlBtn').addEventListener('click',showXml);$('copyXmlBtn').addEventListener('click',function(){copyText(buildXml(),'xmlPreview')});$('backToLiveBtn').addEventListener('click',backToLive);$('newGameFromSummaryBtn').addEventListener('click',newGameAfterSummary);
    window.addEventListener('online',updateNetwork);window.addEventListener('offline',updateNetwork);window.addEventListener('pagehide',function(){if(game)saveGame()});document.addEventListener('visibilitychange',function(){if(document.hidden&&game)saveGame()});
  }
  function registerSW(){if('serviceWorker' in navigator){navigator.serviceWorker.register('sw.js').catch(function(){})}}
  function init(){loadBoards();loadPrefs();loadGame();bind();updateNetwork();renderSetup();startTicker();registerSW()}
  init();
})();
