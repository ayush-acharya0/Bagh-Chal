const socket = new WebSocket("ws://localhost:8080");

let selected = null;    
let gameState = null;    
let myRole = null;

socket.onopen = () => {
  console.log("Connected to server");
};

socket.onmessage = (msg) => {
  const data = JSON.parse(msg.data);

  switch (data.type) {
    case "role":
      
      myRole = data.role;
      console.log("You are:", myRole);
      break;

    case "start":
    case "update":
      gameState = data.gameState;
      selected = null;
      draw();
      break;

    case "wait":
      console.log(data.message);
      break;
    
    case "winner":
        gameState.winner=data.winner;
        showWinner(data.winner);
        console.log(data.winner);
        break;

    case "error":
      alert(data.msg);
      gameState=null;
      selected=null;
      draw();
      break;
  }
};

function sendMove(from, to) {
  socket.send(JSON.stringify({type:"move", move:{from,to}}));
}

const boardLayer = document.getElementById("boardLayer");
const hitLayer = document.getElementById("hitLayer");
const piecesLayer = document.getElementById("piecesLayer");

function pos(r,c){return {x:50+c*100, y:50+r*100};}

function drawBoardLines(){
  const step=100;
  for(let i=0;i<5;i++){
    const h=document.createElementNS("http://www.w3.org/2000/svg","line");
    h.setAttribute("x1",50); h.setAttribute("y1",50+i*step);
    h.setAttribute("x2",450); h.setAttribute("y2",50+i*step);
    h.setAttribute("stroke","#000"); h.setAttribute("stroke-width",2);
    boardLayer.appendChild(h);

    const v=document.createElementNS("http://www.w3.org/2000/svg","line");
    v.setAttribute("x1",50+i*step); v.setAttribute("y1",50);
    v.setAttribute("x2",50+i*step); v.setAttribute("y2",450);
    v.setAttribute("stroke","#000"); v.setAttribute("stroke-width",2);
    boardLayer.appendChild(v);
  }
  const d1=document.createElementNS("http://www.w3.org/2000/svg","line");
  d1.setAttribute("x1",50); d1.setAttribute("y1",50);
  d1.setAttribute("x2",450); d1.setAttribute("y2",450);
  d1.setAttribute("stroke","#000"); d1.setAttribute("stroke-width",2);
  boardLayer.appendChild(d1);

  const d2=document.createElementNS("http://www.w3.org/2000/svg","line");
  d2.setAttribute("x1",450); d2.setAttribute("y1",50);
  d2.setAttribute("x2",50); d2.setAttribute("y2",450);
  d2.setAttribute("stroke","#000"); d2.setAttribute("stroke-width",2);
  boardLayer.appendChild(d2);
}

function createBoardDots(){
  for(let r=0;r<5;r++){
    for(let c=0;c<5;c++){
      const {x,y}=pos(r,c);
      const dot=document.createElementNS("http://www.w3.org/2000/svg","circle");
      dot.setAttribute("cx",x); dot.setAttribute("cy",y); dot.setAttribute("r",20);
      dot.setAttribute("fill","transparent"); dot.setAttribute("stroke","transparent");
      dot.addEventListener("click",()=>onCellClick(r,c));
      hitLayer.appendChild(dot);
    }
  }
}

function onCellClick(r,c){
  if(!gameState) return;
  if(gameState.turn!==myRole) return;
if (gameState.winner) return;
  if(myRole==="goat"){
    if(gameState.phase==="placement"){
      sendMove(null,{r,c});
      return;
    }
    if(!selected){
      if(gameState.board[r][c]===2) selected={r,c};
    } else {
      sendMove(selected,{r,c});
      selected=null;
    }
  }

  if(myRole==="tiger"){
    if(!selected){
      if(gameState.board[r][c]===1) selected={r,c};
    } else {
      sendMove(selected,{r,c});
      selected=null;
    }
  }
}

function draw(){
  if(!gameState) return;
  piecesLayer.innerHTML="";

  for(let r=0;r<5;r++){
    for(let c=0;c<5;c++){
      if(gameState.board[r][c]!==0){
        const {x,y}=pos(r,c);
        const img=document.createElementNS("http://www.w3.org/2000/svg","image");
        img.setAttribute("href",gameState.board[r][c]===1?"tiger.png":"goat.png");
        img.setAttribute("x",x-30); img.setAttribute("y",y-40);
        img.setAttribute("width",75); img.setAttribute("height",75);
        img.setAttribute("pointer-events","none");
        piecesLayer.appendChild(img);
      }
    }
  }
  updateInfo();
}

function updateInfo(){
  if(!gameState) return;
  const goatCapturedEl=document.getElementById('goatcaptured');
  const goatPlacedEl=document.getElementById('goatplaced');
  const turnEl=document.getElementById('turn');

  goatCapturedEl.textContent=`Goats Captured: ${gameState.goatCaptured}`;
  goatPlacedEl.textContent=`Goats Placed: ${gameState.goatPlaced}`;
  turnEl.textContent=`Turn: ${gameState.turn}`;

  if(gameState.turn===myRole) turnEl.style.color='green';
  else turnEl.style.color='red';
}


function showWinner(winner) {
  const overlay = document.getElementById("winnerOverlay");
  const winnerText = document.getElementById("winnerText");
  overlay.style.display = "flex";
  winnerText.textContent = `${winner.toUpperCase()} wins!`;
}

document.getElementById("resetBtn").addEventListener("click", () => {
  location.reload(); // reload page to reset the game
});

 const rules = document.getElementById("rules");
    const rulesBtn = document.getElementById("rulesBtn");
    const closeRules = document.getElementById("closeRules");

    rulesBtn.addEventListener("click", (e) => {
      e.preventDefault();
      rules.style.display = "flex";
    });

    closeRules.addEventListener("click", () => {
      rules.style.display = "none";
    });

    
    rules.addEventListener("click", (e) => {
      if(e.target === rules) rules.style.display = "none";
    });


drawBoardLines();
createBoardDots();
