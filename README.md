# WhisperNet — Privacy-Preserving Peer-to-Peer Communication Platform

**Live Demo:** https://afreenbanu04-art.github.io/WhisperNet/
**Repository:** https://github.com/afreenbanu04-art/WhisperNet
**Author:** Afreen Banu

> A serverless, browser-based communication platform for real-time chat, audio calls, and file sharing — with no signup, no central server, and no message storage.

---

## Table of Contents

- [Overview](#overview)
- [Problem](#problem)
- [Solution](#solution)
- [Features](#features)
- [Tech Stack](#tech-stack)
- [How It Works](#how-it-works)
- [How to Use](#how-to-use)
- [How to Run Locally](#how-to-run-locally)
- [Project Structure](#project-structure)
- [Privacy & Security](#privacy--security)
- [Challenges Solved](#challenges-solved)
- [Limitations](#limitations)
- [Future Work](#future-work)

---

## Overview

WhisperNet is a web application that allows users to communicate directly with each other from their browsers.

Users can:

- Create and join public chat rooms
- Chat privately with a secret code
- Make audio-only calls
- Send images, PDFs, documents, and voice notes
- Save all shared media in an offline library

Everything works without creating an account and without installing any app.

---

## Problem

Most chat applications today work like this:

`User A -> Company Server -> User B`

This creates 3 problems:

1. **Centralized Storage:** Messages, images, and files are stored on a server owned by someone else.
2. **Forced Signup:** Users must share email, phone number, and personal data just to send a message.
3. **Loss of Control:** Even after deleting a chat, data may still exist on the server.

WhisperNet was built to explore a different model: what if messages never go to a server at all?

---

## Solution

WhisperNet uses **WebRTC** to create a direct connection between two browsers:

`User A -> Directly -> User B`

There is no backend database. There is no user account system. The only external service used is a free PeerJS signalling server, which only helps two browsers find each other. It does not receive, store, or see the message content.

Once connected, all text, files, and audio travel directly over an encrypted WebRTC DataChannel / MediaStream.

---

## Features

### 1. Public Rooms - Dynamic, Not Fixed

- Anyone can create a public room with any name, for example `Study Group` or `Mezu's Room`
- No fixed categories. Rooms are created by users, when they need them
- All active rooms are listed in **Active Public Rooms**
- Join by tapping a room in the list, or by entering the 6-letter Room Code
- When a room is created, a unique code is generated and shared with others

### 2. Private Chat - 1-to-1

- Generate a 6-letter secret code
- Share that code with only one person
- That person enters the code to connect directly to you
- No one else can discover or join this private chat

### 3. Audio Call - Voice Only

- Both users agree on a Room Code first, for example `MEZU1`
- Both enter the same code in the Audio Call tab
- A peer-to-peer audio call starts
- No video, designed for low bandwidth and privacy

### 4. Media Sharing

- Send Images: JPG, PNG
- Send Files: PDF, DOC, DOCX, TXT
- Send Voice Notes: Recorded in browser using MediaRecorder API
- File size limit: 10MB for performance and stability

### 5. Media Library - Offline Storage

- Every picture and PDF sent or received is automatically saved
- Stored locally in the browser using **IndexedDB**
- Files remain saved even after page refresh or browser restart
- Filter by: All / Pictures / PDFs & Files
- Download any file anytime, or Clear Library to delete all

### 6. User Experience

- Modern dark gradient UI with card layout
- Responsive design: Works on laptop, tablet, and mobile
- Mobile hamburger menu
- No login screen, no loading of user data

---

## Tech Stack

| Area | Technology |
| :--- | :--- |
| Frontend | HTML5, CSS3 |
| Logic | JavaScript (Vanilla JS, No Framework) |
| Real-time Communication | PeerJS 1.5.4 / WebRTC |
| Audio Capture | Web Audio API, `getUserMedia()` |
| Voice Recording | MediaRecorder API |
| Local Storage | IndexedDB |
| Deployment | GitHub Pages (HTTPS) |
| Version Control | Git / GitHub |

Vanilla JavaScript was used intentionally to understand WebRTC, DOM manipulation, and browser APIs directly, without abstraction from a framework.

---

## How It Works

### 1. Signalling vs. Data

WebRTC needs 2 steps:

**Step 1 - Signalling:** Two browsers find each other using PeerJS cloud server. Only connection info is exchanged.

**Step 2 - Direct Connection:** Once found, browsers connect directly. All messages, files, and audio go over this direct connection. The signalling server is no longer involved.
```
[ Browser A ] -- signalling --> [ PeerJS Cloud ] <-- signalling -- [ Browser B ]
      |
      |-------------- Direct P2P Connection (WebRTC) ----------------|
                         Text / File / Audio
```
### 2. Public Rooms: Lobby + Host Election

**Lobby:**

One fixed peer ID `shh-lobby-v1` acts as a lobby.

- The first user to open the app becomes the Lobby Host
- Other users connect to the Lobby as clients
- The Lobby keeps a list of all active rooms: `{ Code, Name, Host Name }`
- When a new room is created, the Lobby broadcasts the updated list to everyone
- This is how the Active Public Rooms list works without a backend server

**Host Election:**

When a user joins a room, the app tries to become Host with ID `shh-room-[CODE]`.

- If the ID is free → User becomes Host
- If PeerJS returns error `unavailable-id` → Host already exists → User automatically becomes a Joiner and connects to the existing Host

This method is instant and avoids race conditions. An earlier version used a 2.5-second timeout to detect a host, which caused two users opening at the same time to both become Hosts in separate isolated rooms. The error-based election fixes this.

**Message Flow in a Public Room:**

- Joiner sends message → Host
- Host receives message → Forwards it to all other Joiners
- Host also displays the message locally

### 3. Private Chat

- Host creates a peer with ID `shh-secret-[CODE]`
- Friend connects with `peer.connect('shh-secret-[CODE]')`
- A 1-to-1 DataConnection is established for messages and files

### 4. Audio Call

- Host creates a peer with ID `shh-audio-host-[CODE]`
- If ID is already taken, user becomes Caller and calls the Host
- Caller uses `peer.call(hostId, micStream)`
- Host answers with `call.answer(micStream)`
- Remote audio stream is played using an `Audio` element

### 5. Media Library

- When a file is sent or received, it is converted to a `Blob`
- The Blob is stored in IndexedDB object store `files` with name, type, sender, and time
- On opening the Library tab, all records are read from IndexedDB and rendered as cards with preview and Download button

---

## How to Use

### Create a Public Room

1. Go to **Public Rooms**
2. Enter Your Name
3. Enter Room Name, for example `Mezu's Room`
4. Click **Create Room**
5. A 6-letter code will be shown. Share it with others
6. Others will also see your room in Active Public Rooms list

### Join a Public Room

1. Go to **Public Rooms**
2. Enter Your Name
3. Either tap a room in Active Public Rooms, OR enter Room Code and click **Join**

### Start a Private Chat

1. Go to **Private Chat**
2. Enter Your Name → Click **Generate** → Copy Code
3. Share code with your friend
4. Friend enters your code → Click **Join**

### Start an Audio Call

1. Agree on a code in chat, for example `MEZU1`
2. Go to **Audio Call**
3. Both users enter the same code
4. Click **Join Audio Call** → Allow Microphone when browser asks
5. Click **End Call** to disconnect

### Use the Library

1. Send an image or PDF in any chat
2. Go to **Library**
3. View, Download, or Clear saved files

---

## How to Run Locally

No build step, no npm, no backend required.

**Option 1 - Clone:**

```bash
git clone https://github.com/afreenbanu04-art/WhisperNet.git
git clone https://github.com/afreenbanu04-art/WhisperNet.git
cd WhisperNet

Then open index.html in your browser.

**Option 2 - VS Code Live Server:**

1. Open the folder in VS Code
2. Install the Live Server extension
3. Right-click index.html → Open with Live Server
├── index.html      # Full application - HTML + CSS + JavaScript
├── README.md       # Project documentationindex.html contains:
<style> — UI styling, layout, responsive design<body> — 4 views: Public Rooms, Private Chat, Audio Call, Library<script> — PeerJS connection logic, Lobby, Host Election, Chat, File Transfer, Voice Recording, IndexedDB LibrarySingle-file structure was chosen for simple deployment on GitHub Pages.
## Project Structure

```
WhisperNet/
├── index.html      # Full application
├── README.md       # Project documentation
```

## Privacy & Security

| Principle | Implementation |
| :--- | :--- |
| No Signup | No email, phone, or password is collected |
| No Server Storage | Messages are never saved to a database |
| Encrypted Connection | WebRTC DataChannel uses DTLS encryption by default |
| Ephemeral Rooms | When the host closes the tab, the room is gone |
| Local Storage Only | Media Library lives only in the user's own browser |
| No Tracking | No analytics, no cookies, no ads |
If the Host closes the tab, the Public Room closes. There is no automatic host migration yet.If the Lobby Host leaves, the Active Rooms list is cleared until a new Lobby is created.No chat history after refresh, by design for privacy.Best performance on Chrome / Edge desktop. Mobile browsers may vary for audio calls.Future Work
Host migration: Automatically promote a member to Host if Host leavesEnd-to-end encryption using WebCrypto API on top of WebRTCGroup audio calls with more than 2 participantsUser-controlled encrypted message backupPerformance measurement: Latency and bandwidth comparison of P2P vs server-based chatTyping indicator, online user count per room, and read receiptsAuthor
Afreen Banu
GitHub: https://github.com/afreenbanu04-artProject: https://afreenbanu04-art.github.io/WhisperNet/Built to explore peer-to-peer systems, real-time communication, and privacy-first design.
