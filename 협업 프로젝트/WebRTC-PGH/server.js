const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

// Express 앱을 HTTP 서버로 감싸고 Socket.IO를 붙입니다.
const app = express();
const server = http.createServer(app);
const io = new Server(server);

// public 폴더 안의 HTML/CSS/JS 파일을 브라우저에 제공합니다.
app.use(express.static("public"));

// 접속한 사용자 정보를 socket id 기준으로 저장합니다.
const users = {};

// 사용자가 서버에 접속할 때마다 socket 하나가 생성됩니다.
io.on("connection", (socket) => {
  console.log("사용자 접속:", socket.id);

  // 사용자가 방에 입장하면 방 정보와 닉네임을 저장하고 같은 방에 참가시킵니다.
  socket.on("join-room", ({ roomId, nickname }) => {
    users[socket.id] = {
      roomId,
      nickname,
    };

    socket.join(roomId);

    // 현재 방에 이미 들어와 있던 사용자 목록을 가져옵니다.
    const room = io.sockets.adapter.rooms.get(roomId);

    // 새로 들어온 본인을 제외하고 기존 사용자 목록만 만듭니다.
    const existingUsers = room
      ? Array.from(room)
          .filter((id) => id !== socket.id)
          .map((id) => ({
            id,
            nickname: users[id]?.nickname || "이름없음",
          }))
      : [];

    // 새 사용자에게 기존 사용자 목록을 보내 WebRTC offer를 만들게 합니다.
    socket.emit("existing-users", existingUsers);

    // 기존 사용자들에게 새 사용자가 들어왔다는 사실을 알립니다.
    socket.to(roomId).emit("user-joined", {
      id: socket.id,
      nickname,
    });

    // 같은 방 채팅창에 입장 안내 메시지를 보냅니다.
    socket.to(roomId).emit("system-message", {
      message: `${nickname}님이 입장했습니다.`,
    });

    console.log(`${nickname} 입장 / 방: ${roomId}`);
  });

  // WebRTC offer를 특정 상대방에게 그대로 전달합니다.
  socket.on("offer", ({ targetId, offer }) => {
    io.to(targetId).emit("offer", {
      senderId: socket.id,
      senderNickname: users[socket.id]?.nickname || "이름없음",
      offer,
    });
  });

  // WebRTC answer를 offer를 보낸 상대방에게 전달합니다.
  socket.on("answer", ({ targetId, answer }) => {
    io.to(targetId).emit("answer", {
      senderId: socket.id,
      answer,
    });
  });

  // ICE candidate도 서버가 내용을 바꾸지 않고 대상 사용자에게 중계합니다.
  socket.on("ice-candidate", ({ targetId, candidate }) => {
    io.to(targetId).emit("ice-candidate", {
      senderId: socket.id,
      candidate,
    });
  });

  // 채팅 메시지
  // 채팅 메시지는 같은 방 전체 사용자에게 다시 전달합니다.
  socket.on("chat-message", ({ roomId, nickname, message }) => {
    console.log("채팅 수신:", roomId, nickname, message)
    
    io.to(roomId).emit("chat-message", {
      nickname,
      message,
      time: new Date().toLocaleTimeString("ko-KR", {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });
  });

  // 연결이 끊어지기 직전에 아직 방 정보를 알 수 있으므로 퇴장 알림을 보냅니다.
  socket.on("disconnecting", () => {
    const userInfo = users[socket.id];

    if (userInfo) {
      // 같은 방 사용자들이 화면에서 이 사용자의 영상 카드를 제거하도록 알립니다.
      socket.to(userInfo.roomId).emit("user-left", socket.id);

      // 채팅창에도 퇴장 안내 메시지를 표시합니다.
      socket.to(userInfo.roomId).emit("system-message", {
        message: `${userInfo.nickname}님이 퇴장했습니다.`,
      });
    }
  });

  // 연결이 완전히 끊어진 뒤 서버 메모리에서 사용자 정보를 제거합니다.
  socket.on("disconnect", () => {
    console.log("사용자 연결 종료:", socket.id);
    delete users[socket.id];
  });
});

// 3000번 포트에서 웹 서버와 Socket.IO 서버를 함께 실행합니다.
server.listen(5000, () => {
  console.log("서버 실행 중: http://localhost:5000");
});
