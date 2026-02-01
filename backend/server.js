const WebSocket = require("ws");

const wss = new WebSocket.Server({ port: 8080 });
const rooms = {};

function createInitialGameState() {
  return {
    board: [
      [1,0,0,0,1],
      [0,0,0,0,0],
      [0,0,0,0,0],
      [0,0,0,0,0],
      [1,0,0,0,1]
    ],
    goatCaptured: 0,
    goatPlaced: 0,
    phase: "placement",
    turn: "goat",
    winner: null
  };
}

wss.on("connection", player => {
  const roomId = "r1";
  if(!rooms[roomId]) {
    rooms[roomId] = {players:[], gameState: createInitialGameState()};
  }
  const room = rooms[roomId];
  room.players.push(player);

  const role = room.players.length===1?"goat":"tiger";
  player.role = role;
  player.roomId = roomId;

  player.send(JSON.stringify({type:"role", role}));

  if(room.players.length===2){
    room.players.forEach(p=>{
      p.send(JSON.stringify({type:"start", gameState: room.gameState}));
    });
  } else {
    player.send(JSON.stringify({type:"wait", message:"Waiting for another player"}));
  }

  player.on("message", msg=>{
    const data = JSON.parse(msg);
    if(data.type!=="move") return;
    const room = rooms[player.roomId];
if(room.gameState.winner) return;
    if(room.gameState.turn !== player.role) return;

    applyMove(room.gameState, data.move, player.role,room);

    room.players.forEach(p=>{
      if(p.readyState===WebSocket.OPEN){
        p.send(JSON.stringify({type:"update", gameState: room.gameState}));
      }
    });
  });

  player.on("close", ()=>{
    resetRoom(room);
  });
});

function isAdjacent(r1,c1,r2,c2) {
  return Math.abs(r1-r2)<=1 && Math.abs(c1-c2)<=1 && !(r1===r2 && c1===c2);
}

function canTigerCapture(board, from, to) {
  const dr = to.r - from.r;
  const dc = to.c - from.c;

  // capture only over 1 cell in straight/diagonal
  if(Math.abs(dr)===2 && dc===0) {
    const mid = {r: from.r + dr/2, c: from.c};
    return board[mid.r][mid.c] === 2;
  }
  if(Math.abs(dc)===2 && dr===0) {
    const mid = {r: from.r, c: from.c + dc/2};
    return board[mid.r][mid.c] === 2;
  }
  if(Math.abs(dr)===2 && Math.abs(dc)===2) {
    const mid = {r: from.r + dr/2, c: from.c + dc/2};
    return board[mid.r][mid.c] === 2;
  }
  return false;
}

function applyMove(gameState, move, role, room) {
  const board = gameState.board;

  if(role==="goat") {
    if(gameState.phase==="placement") {
      board[move.to.r][move.to.c] = 2;
      gameState.goatPlaced++;
      gameState.turn = "tiger";
      if(gameState.goatPlaced===20) gameState.phase="movement";
    } else {
      board[move.to.r][move.to.c] = 2;
      board[move.from.r][move.from.c] = 0;
      gameState.turn = "tiger";
    }
  }

  if(role==="tiger") {
    if(isAdjacent(move.from.r, move.from.c, move.to.r, move.to.c) && board[move.to.r][move.to.c]===0) {
      board[move.to.r][move.to.c] = 1;
      board[move.from.r][move.from.c] = 0;
      gameState.turn = "goat";
    } else if(canTigerCapture(board, move.from, move.to)) {
      const mid = {r: (move.from.r+move.to.r)/2, c:(move.from.c+move.to.c)/2};
      mid.r = Math.floor(mid.r);
      mid.c = Math.floor(mid.c);
      board[mid.r][mid.c] = 0;
      board[move.to.r][move.to.c] = 1;
      board[move.from.r][move.from.c] = 0;
      gameState.goatCaptured++;
      gameState.turn = "goat";
    }

    if(gameState.goatCaptured===5){
      gameState.winner = "tiger";
      room.players.forEach(p=>{
        if(p.readyState===WebSocket.OPEN){
          p.send(JSON.stringify({type:"winner", winner:"tiger"}));
        }
      });
    }
  }

  
  const tigersBlocked = checkTigerBlocked(board);
  if(tigersBlocked){
    gameState.winner = "goat";
    room.players.forEach(p=>{
      if(p.readyState===WebSocket.OPEN){
        p.send(JSON.stringify({type:"winner", winner:"goat"}));
      }
    });
  }
}

function checkTigerBlocked(board){
  const tigerPositions = [];
  for(let r=0;r<5;r++){
    for(let c=0;c<5;c++){
      if(board[r][c]===1) tigerPositions.push({r,c});
    }
  }

  for(const tiger of tigerPositions){
    for(let dr=-1;dr<=1;dr++){
      for(let dc=-1;dc<=1;dc++){
        const nr = tiger.r + dr;
        const nc = tiger.c + dc;
        if(nr<0||nr>4||nc<0||nc>4) continue;
        if(board[nr][nc]===0) return false; // at least 1 tiger can move
        
        const jumpR = tiger.r + dr*2;
        const jumpC = tiger.c + dc*2;
        if(jumpR<0||jumpR>4||jumpC<0||jumpC>4) continue;
        if(canTigerCapture(board, tiger, {r:jumpR,c:jumpC})) return false;
      }
    }
  }
  return true; // all tigers blocked
}


// Reset room if player disconnects
function resetRoom(room) {
  room.players.forEach(p=>{
    if(p.readyState===WebSocket.OPEN){
      p.send(JSON.stringify({type:"error", msg:"Opponent disconnected. Game reset."}));
    }
  });
  room.players = [];
  room.gameState = createInitialGameState();
}


