
let peer, conn, call, stream, myCode = '';
let pubPeer, pubConn, pubClients = [], isHost = false;
let recorder, chunks = [], recording = false;
let peerAudio, callAudio, audioRoomCode = '';
const $ = id => document.getElementById(id);
const menuEl = $('menu');
function showMenu(){ menuEl.classList.toggle('open'); }
function showTab(t){
  ['public','private','audio','library'].forEach(x => {
    $('view-'+x).classList.toggle('hidden', x !== t);
    $('tab-'+x).classList.toggle('active', x === t);
  });
  menuEl.classList.remove('open');
  if(t === 'library') renderLibrary(libFilter);
}
function esc(s){ let d = document.createElement('div'); d.textContent = s || ''; return d.innerHTML; }
function myName(room){ return ($(room === 'private' ? 'myName' : 'pubName').value.trim() || 'Anonymous'); }
function add(box, who, name, html){
  let b = $(box);
  b.innerHTML += '<div class="msg ' + who + '"><span class="name">' + esc(name) + '</span>' + html + '</div>';
  b.scrollTop = b.scrollHeight;
}
function makeCode(){
  let c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789', s = '';
  for(let i = 0; i < 6; i++) s += c[Math.floor(Math.random() * c.length)];
  return s;
}
function initPrivate(){
  myCode = makeCode();
  $('my').value = myCode;
  $('status').textContent = 'Creating for ' + myName('private') + '...';
  if(peer) peer.destroy();
  peer = new Peer('whispernet-secret-' + myCode);
  peer.on('open', () => { $('status').textContent = 'Ready, share code ' + myCode; });
  peer.on('error', e => { $('status').textContent = 'Tap Generate again: ' + e.type; });
  peer.on('connection', c => { conn = c; setupPrivate(); });
}
function copyCode(){
  if(myCode){ navigator.clipboard.writeText(myCode); alert('Copied ' + myCode); }
}
function connectPrivate(){
  let r = $('remote').value.trim().toUpperCase();
  if(!peer) return alert('First type name and tap Generate');
  if(r.length !== 6) return alert('Enter 6-letter code');
  conn = peer.connect('whispernet-secret-' + r);
  setupPrivate();
}
function setupPrivate(){
  conn.on('open', () => {
    $('badge').textContent = 'Connected as ' + myName('private');
    $('badge').className = 'badge online';
    conn.send({type:'text', name:myName('private'), text:'joined the private chat'});
  });
  conn.on('data', d => receive('privMsgs', d));
}
let currentPubRoom = '', currentPubCode = '';
let lobbyPeer, lobbyConn, activeRooms = {}, lobbyClients = [];
function renderActiveRooms(){
  let keys = Object.keys(activeRooms);
  if(!keys.length){ $('roomList').innerHTML = '<p class="hint">No active rooms yet. Create one above!</p>'; return; }
  $('roomList').innerHTML = keys.map(code => {
    let r = activeRooms[code];
    return '<button class="room-card ' + (currentPubCode === code ? 'active-room' : '') + '" onclick="joinPublicRoom(\'' + code + '\',\'' + esc(r.name).replace(/'/g,'') + '\')">' +
      '<div style="font-size:26px">🌐</div>' +
      '<div style="font-weight:800;margin-top:6px;font-size:15px">' + esc(r.name) + '</div>' +
      '<div style="font-size:12px;color:#777">Code: ' + code + ' • Host: ' + esc(r.host) + '</div>' +
      (currentPubCode === code ? '<div style="font-size:11px;color:#00a651;font-weight:800;margin-top:6px">● YOU ARE HERE</div>' : '<div style="font-size:11px;color:#999;margin-top:6px">Tap to join →</div>') +
      '</button>';
  }).join('');
}
function connectLobby(){
  if(lobbyPeer) return;
  lobbyPeer = new Peer('whispernet-lobby-v1');
  lobbyPeer.on('open', () => { renderActiveRooms(); });
  lobbyPeer.on('connection', c => {
    lobbyClients.push(c);
    c.on('data', d => {
      if(d.type === 'create-room'){
        activeRooms[d.code] = {name:d.name, host:d.host};
        renderActiveRooms();
        lobbyClients.forEach(x => { if(x.open) x.send({type:'room-list', rooms:activeRooms}); });
      }
      if(d.type === 'get-rooms') c.send({type:'room-list', rooms:activeRooms});
    });
  });
  lobbyPeer.on('error', err => {
    if(err.type === 'unavailable-id'){
      let p = new Peer();
      p.on('open', () => {
        lobbyConn = p.connect('whispernet-lobby-v1');
        lobbyConn.on('open', () => lobbyConn.send({type:'get-rooms'}));
        lobbyConn.on('data', d => { if(d.type === 'room-list'){ activeRooms = d.rooms; renderActiveRooms(); } });
      });
      lobbyPeer = p;
    }
  });
}
connectLobby();
function createPublicRoom(){
  let name = $('newRoomName').value.trim();
  if(!name) return alert('Type a room name, e.g. Mezu Room');
  let code = makeCode();
  activeRooms[code] = {name:name, host:myName('public')};
  renderActiveRooms();
  if(lobbyConn && lobbyConn.open) lobbyConn.send({type:'create-room', code:code, name:name, host:myName('public')});
  lobbyClients.forEach(x => { if(x.open) x.send({type:'room-list', rooms:activeRooms}); });
  joinPublicRoom(code, name);
  alert('Room created! Code: ' + code + ' - Share this code, or others will see it in Active Rooms list.');
}
function joinByCode(){
  let code = $('joinRoomCode').value.trim().toUpperCase();
  if(!code) return alert('Enter Room Code');
  let r = activeRooms[code];
  joinPublicRoom(code, r ? r.name : 'Room ' + code);
}
function joinPublicRoom(code, name){
  currentPubCode = code; currentPubRoom = name;
  $('currentRoom').textContent = 'In: ' + name + ' (' + code + ')';
  $('pubMsgs').innerHTML = '';
  add('pubMsgs', '', 'System', 'Joining ' + name + '...');
  $('pubBadge').textContent = 'Joining...';
  if(pubPeer) pubPeer.destroy();
  pubClients = []; isHost = false;
  pubPeer = new Peer('whispernet-room-' + code);
  pubPeer.on('open', () => {
    isHost = true;
    $('pubBadge').textContent = 'Host: ' + myName('public');
    $('pubBadge').className = 'badge online';
    add('pubMsgs', 'me', myName('public'), 'You are host of ' + name);
  });
  pubPeer.on('connection', c => {
    pubClients.push(c);
    c.on('data', d => { receive('pubMsgs', d); pubClients.forEach(x => { if(x !== c && x.open) x.send(d); }); });
  });
  pubPeer.on('error', err => {
    if(err.type === 'unavailable-id'){
      let p = new Peer();
      p.on('open', () => {
        pubConn = p.connect('whispernet-room-' + code);
        pubConn.on('open', () => {
          $('pubBadge').textContent = 'In Room as ' + myName('public');
          $('pubBadge').className = 'badge online';
          pubConn.send({type:'text', name:myName('public'), text:'joined ' + name});
        });
        pubConn.on('data', d => receive('pubMsgs', d));
      });
      pubPeer = p; isHost = false;
    }
  });
  renderActiveRooms();
}
function sendData(room, data){
  data.name = myName(room);
  if(room === 'private'){
    if(!conn || !conn.open){ alert('Private: not connected'); return false; }
    conn.send(data);
  } else {
    if(isHost) pubClients.forEach(c => { if(c.open) c.send(data); });
    else if(pubConn && pubConn.open) pubConn.send(data);
    else { alert('Join a Public Room first - create or tap a room above'); return false; }
  }
  return true;
}
function receive(box, d){
  let url = d.data ? URL.createObjectURL(new Blob([d.data], {type: d.fileType || 'audio/webm'})) : '';
  if(d.type === 'text') add(box, '', d.name, esc(d.text));
  if(d.type === 'image'){ add(box, '', d.name, '<img src="' + url + '">'); saveToLibrary(d.name2 || 'shared-image.png', d.fileType || 'image/png', new Blob([d.data], {type: d.fileType}), d.name); }
  if(d.type === 'voice') add(box, '', d.name, '🎤 Voice note<br><audio controls preload="auto" src="' + url + '"></audio>');
  if(d.type === 'file'){ add(box, '', d.name, '📄 <a href="' + url + '" download="' + d.name2 + '">Download ' + esc(d.name2) + '</a>'); saveToLibrary(d.name2 || 'shared-file', d.fileType || 'application/pdf', new Blob([d.data], {type: d.fileType}), d.name); }
}
function sendText(room){
  let inp = $(room === 'private' ? 'privText' : 'pubText');
  let v = inp.value.trim();
  if(!v) return;
  if(sendData(room, {type:'text', text:v})){
    add(room === 'private' ? 'privMsgs' : 'pubMsgs', 'me', myName(room), esc(v));
    inp.value = '';
  }
}
async function sendFile(e, room){
  let f = e.target.files[0];
  if(!f) return;
  if(f.size > 10485760) return alert('Under 10MB');
  let buf = await f.arrayBuffer();
  let img = f.type.startsWith('image/');
  if(sendData(room, {type: img ? 'image' : 'file', name2:f.name, fileType:f.type, data:buf})){
    add(room === 'private' ? 'privMsgs' : 'pubMsgs', 'me', myName(room), img ? '<img src="' + URL.createObjectURL(f) + '">' : '📄 ' + esc(f.name));
    saveToLibrary(f.name, f.type, new Blob([buf], {type:f.type}), myName(room));
  }
}
async function toggleVoice(room, btn){
  if(!recording){
    try { stream = await navigator.mediaDevices.getUserMedia({audio:true}); }
    catch(e){ alert('Allow Mic first - click lock icon in address bar'); return; }
    let mime = 'audio/webm';
    if(!MediaRecorder.isTypeSupported(mime)) mime = '';
    recorder = new MediaRecorder(stream, mime ? {mimeType: mime} : undefined);
    chunks = [];
    recorder.ondataavailable = e => { if(e.data.size > 0) chunks.push(e.data); };
    recorder.onstop = async () => {
      let blob = new Blob(chunks, {type: 'audio/webm'});
      let buf = await blob.arrayBuffer();
      if(sendData(room, {type:'voice', fileType: 'audio/webm', data: buf})){
        add(room === 'private' ? 'privMsgs' : 'pubMsgs', 'me', myName(room), '🎤 Voice note<br><audio controls preload="auto" src="' + URL.createObjectURL(blob) + '"></audio>');
      }
      if(stream) stream.getTracks().forEach(t => t.stop());
    };
    recorder.start();
    recording = true;
    btn.classList.add('rec');
    btn.textContent = '⏹️';
  } else {
    recorder.stop();
    recording = false;
    btn.classList.remove('rec');
    btn.textContent = '🎤';
  }
}
async function joinAudio(){
  let room = $('audioRoom').value.trim().toUpperCase();
  if(!room) return alert('Type a Room Code, e.g. MEZU1');
  if(room.length < 3) return alert('Room Code must be 3+ letters');
  audioRoomCode = room;
  $('callStatus').textContent = 'Joining room ' + room + '... Please Allow Mic';
  try { stream = await navigator.mediaDevices.getUserMedia({audio:true}); }
  catch(e){ $('callStatus').textContent = 'Mic blocked. Click lock icon -> Allow Mic, then try again.'; return; }
  if(peerAudio) peerAudio.destroy();
  peerAudio = new Peer('whispernet-audio-host-' + room);
  peerAudio.on('open', () => {
    $('callStatus').textContent = 'Waiting for other person in room ' + room + '... You are host.';
  });
  peerAudio.on('call', inc => {
    callAudio = inc;
    callAudio.answer(stream);
    callAudio.on('stream', playRemote);
  });
  peerAudio.on('error', err => {
    if(err.type === 'unavailable-id'){
      let caller = new Peer();
      caller.on('open', () => {
        $('callStatus').textContent = 'Calling host in room ' + room + '...';
        let c = caller.call('whispernet-audio-host-' + room, stream);
        callAudio = c;
        c.on('stream', playRemote);
        c.on('error', () => { $('callStatus').textContent = 'Host not found. Try again.'; });
      });
      peerAudio = caller;
    } else {
      $('callStatus').textContent = 'Error: ' + err.type + '. Try again.';
    }
  });
}
function playRemote(s){
  let a = new Audio();
  a.srcObject = s;
  a.play();
  $('callStatus').textContent = 'On audio call in room ' + audioRoomCode;
}
function endAudio(){
  if(callAudio) callAudio.close();
  if(peerAudio) peerAudio.destroy();
  if(stream) stream.getTracks().forEach(t => t.stop());
  $('callStatus').textContent = 'Call ended';
}
let libDB, libFilter = 'all';
let libReq = indexedDB.open('whispernet-library-db', 1);
libReq.onupgradeneeded = e => { e.target.result.createObjectStore('files', {keyPath:'id', autoIncrement:true}); };
libReq.onsuccess = e => { libDB = e.target.result; renderLibrary('all'); };
function saveToLibrary(name, type, blob, sender){
  if(!libDB) return;
  let tx = libDB.transaction('files','readwrite');
  tx.objectStore('files').add({name:name, type:type, blob:blob, sender:sender || 'You', time:new Date().toLocaleString()});
  tx.oncomplete = () => renderLibrary(libFilter);
}
function renderLibrary(filter){
  libFilter = filter;
  if(!libDB) return;
  let req = libDB.transaction('files','readonly').objectStore('files').getAll();
  req.onsuccess = () => {
    let files = req.result.filter(f => filter === 'all' || (filter === 'image' ? f.type.startsWith('image/') : !f.type.startsWith('image/')));
    $('libCount').textContent = files.length + ' files saved';
    if(!files.length){ $('libGrid').innerHTML = '<p class="hint">No files yet. Send a picture or PDF in Public or Private chat.</p>'; return; }
    $('libGrid').innerHTML = files.map(f => {
      let url = URL.createObjectURL(f.blob);
      let preview = f.type.startsWith('image/') ? '<img src="' + url + '" style="width:100%;height:110px;object-fit:cover;border-radius:12px">' : '<div style="height:110px;background:#f1f1f6;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:36px">📄</div>';
      return '<div class="lib-card">' + preview +
        '<div style="font-size:12px;font-weight:800;margin-top:8px;word-break:break-word">' + esc(f.name) + '</div>' +
        '<div style="font-size:11px;color:#888">' + esc(f.sender) + ' • ' + f.time + '</div>' +
        '<a href="' + url + '" download="' + esc(f.name) + '" style="display:block;text-align:center;background:#7c5cff;color:#fff;padding:8px;border-radius:10px;margin-top:8px;font-size:12px;font-weight:800;text-decoration:none">Download</a></div>';
    }).join('');
  };
}
function clearLibrary(){
  if(!confirm('Delete all saved files from Library?')) return;
  libDB.transaction('files','readwrite').objectStore('files').clear().onsuccess = () => renderLibrary('all');
}
document.addEventListener('keydown', e => {
  if(e.key === 'Enter' && document.activeElement.id === 'pubText') sendText('public');
  if(e.key === 'Enter' && document.activeElement.id === 'privText') sendText('private');
});