WhisperNetP2P audio + chat app. No signup, no video. Built to learn WebRTC properly.

Live: https://afreenbanu04-art.github.io/WhisperNet/


What it does
 
 Public Rooms - create a room, others join by code or from active list
 Private Chat - 1-to-1 with a 6-letter secret code
 Audio Call - same code for both people, audio only
 Library - pictures & PDFs auto-saved in browser (IndexedDB), even after refresh
 
 How I built it
 
 Vanilla JS + PeerJS. No framework, because I wanted to understand WebRTC directly.
 Structure:
 index.html - layout
 style.css - styling
 app.js - all logic, WebRTC + IndexedDB
 
 Hard part I fixed
 
 Host election. First I used a 2.5s timeout to decide who is host, but it raced. Changed it to error-based: try to take whispernet-room-[CODE], if unavailable-id error comes, you are a guest and connect to host. Much more reliable.
 
 Limitations
 Uses PeerJS cloud + public STUN servers. Users behind strict symmetric NAT / corporate firewall may fail without a dedicated TURN server. Not added yet due to cost.
 Rooms close when host leaves. No persistent server.