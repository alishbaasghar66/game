/* Mini Runner Game
  - Run & jump to avoid obstacles
  - Collect coins to increase score
  - Select character (ninja/robot/cat)
*/

const player = document.getElementById('player');
const charSelect = document.getElementById('charSelect');
const startBtn = document.getElementById('startBtn');
const restartBtn = document.getElementById('restartBtn');
const overlay = document.getElementById('overlay');
const overlayTitle = document.getElementById('overlayTitle');
const overlaySub = document.getElementById('overlaySub');
const actors = document.getElementById('actors');
const scoreEl = document.getElementById('score');
const gameArea = document.getElementById('gameArea');

let gameRunning = false;
let gravity = 0.9;
let jumpSpeed = -14;
let playerY = 0;
let velocityY = 0;
let isGrounded = true;
let playerBottom = 80; // px above bottom
let spawnTimer = 0;
let spawnInterval = 1200; // ms
let lastTime = null;
let obstacles = [];
let coins = [];
let score = 0;
let speed = 5; // base speed (px per frame basis)

// Set character style when selection changes
charSelect.addEventListener('change', (e) => {
  updateCharacter(e.target.value);
});
function updateCharacter(name){
  player.classList.remove('ninja','robot','cat');
  player.classList.add(name);
}
updateCharacter(charSelect.value);

// Keyboard/jump
document.addEventListener('keydown', (e) => {
  if ((e.code === 'Space' || e.code === 'ArrowUp') && gameRunning) {
    jump();
  }
  // start with Enter
  if (e.code === 'Enter' && !gameRunning) startGame();
});

startBtn.addEventListener('click', startGame);
restartBtn.addEventListener('click', startGame);

// Jump function
function jump(){
  if (!isGrounded) return;
  velocityY = jumpSpeed;
  isGrounded = false;
  player.classList.remove('run');
  player.classList.add('jumping');
  // small sound effect would play here if added
}

// Create obstacle DOM element
function createObstacle(type='small'){
  const el = document.createElement('div');
  el.classList.add('obstacle');
  if(type==='tall') el.classList.add('tall');
  // spawn on right edge
  el.style.right = '-80px';
  const startX = gameArea.clientWidth + 40;
  const width = el.offsetWidth || (type==='tall' ? 44 : 44);
  const height = type==='tall' ? 68 : 44;
  actors.appendChild(el);
  return {el, x: startX, width, height, type};
}

// Create coin
function createCoin(yOffset = 140){
  const c = document.createElement('div');
  c.classList.add('coin');
  c.textContent = '★';
  c.style.right = '-60px';
  c.style.bottom = `${yOffset}px`;
  actors.appendChild(c);
  return {el:c, x: gameArea.clientWidth + 40, width:28, height:28};
}

// Remove DOM safe
function removeActor(obj){
  try{ actors.removeChild(obj.el); } catch(e){}
}

// Collision detection (AABB)
function collides(a, b){
  // a and b should have x, width, bottom/height
  const ax1 = a.x, ax2 = a.x + (a.width || a.el.offsetWidth);
  const ay1 = a.bottom || 0, ay2 = (a.bottom || 0) + (a.height || a.el.offsetHeight);
  const bx1 = b.x, bx2 = b.x + (b.width || b.el.offsetWidth);
  const by1 = b.bottom || 0, by2 = (b.bottom || 0) + (b.height || b.el.offsetHeight);
  return !(ax2 < bx1 || ax1 > bx2 || ay2 < by1 || ay1 > by2);
}

// Start game
function startGame(){
  // reset
  gameRunning = true;
  lastTime = null;
  spawnTimer = 0;
  obstacles.forEach(removeActor);
  coins.forEach(removeActor);
  obstacles = [];
  coins = [];
  score = 0;
  speed = 5;
  scoreEl.textContent = score;
  overlay.classList.add('hid');
  startBtn.disabled = true;
  restartBtn.disabled = false;
  player.style.left = '80px';
  player.style.bottom = `${playerBottom}px`;
  player.classList.remove('jumping');
  player.classList.add('run');
  isGrounded = true;
  velocityY = 0;
  playerY = playerBottom;
  requestAnimationFrame(loop);
}

// Game Over
function gameOver(){
  gameRunning = false;
  overlay.classList.remove('hid');
  overlayTitle.textContent = 'Game Over';
  overlaySub.innerHTML = `Score: <strong>${score}</strong><br>Try again!`;
  startBtn.disabled = false;
  restartBtn.disabled = false;
  player.classList.remove('run');
}

// Game Loop
function loop(timestamp){
  if(!gameRunning) return;
  if(!lastTime) lastTime = timestamp;
  const dt = timestamp - lastTime;
  lastTime = timestamp;

  // spawn timer
  spawnTimer += dt;
  if(spawnTimer > spawnInterval){
    spawnTimer = 0;
    // random choose obstacle or coin
    if(Math.random() < 0.65){
      // obstacle
      const type = Math.random() < 0.25 ? 'tall' : 'small';
      const obs = createObstacle(type);
      obs.x = gameArea.clientWidth + 30;
      obs.bottom = 82;
      obstacles.push(obs);
    } else {
      // coin with random height
      const y = 120 + Math.random()*80;
      const coin = createCoin(y);
      coin.x = gameArea.clientWidth + 30;
      coin.bottom = y;
      coins.push(coin);
    }
    // slightly increase difficulty
    if(spawnInterval > 700) spawnInterval -= 20;
    speed += 0.06; // grow speed over time
  }

  // Update player physics
  if(!isGrounded){
    velocityY += gravity * 0.6; // gravity effect
    playerY += velocityY;
    if(playerY >= playerBottom){
      playerY = playerBottom;
      isGrounded = true;
      velocityY = 0;
      player.classList.remove('jumping');
      player.classList.add('run');
    }
    player.style.bottom = `${playerY}px`;
  }

  // Move obstacles
  for(let i = obstacles.length-1; i >= 0; i--){
    const o = obstacles[i];
    o.x -= speed;
    const px = gameArea.clientWidth - o.x; // visual right->left movement
    o.el.style.right = `${o.x - gameArea.clientWidth}px`; // negative right puts it from right edge
    // update bounding boxes
    o.bottom = o.type === 'tall' ? 80 : 82;
    // collision: create player rect
    const playerRect = {
      x: 80,
      width: player.offsetWidth,
      bottom: playerY,
      height: player.offsetHeight
    };
    const obsRect = {
      x: gameArea.clientWidth - o.x,
      width: o.width,
      bottom: o.bottom,
      height: o.height
    };
    // adjust obsRect.x to match player's coordinate space
    obsRect.x = gameArea.clientWidth - o.x - o.width; // compute left coordinate
    // But collides() expects x as distance from left; simplify by using DOM's getBoundingClientRect for accuracy:
    const pbox = player.getBoundingClientRect();
    const obox = o.el.getBoundingClientRect();
    // collision check
    if(!(pbox.right < obox.left || pbox.left > obox.right || pbox.bottom < obox.top || pbox.top > obox.bottom)){
      // hit
      gameOver();
      return;
    }

    // remove offscreen
    if(o.x < -120){
      removeActor(o);
      obstacles.splice(i,1);
      score += 1; // survive past obstacle -> points
      scoreEl.textContent = score;
    }
  }

  // Move coins
  for(let i = coins.length-1; i >= 0; i--){
    const c = coins[i];
    c.x -= speed;
    c.el.style.right = `${c.x - gameArea.clientWidth}px`;
    const pbox = player.getBoundingClientRect();
    const cbox = c.el.getBoundingClientRect();
    if(!(pbox.right < cbox.left || pbox.left > cbox.right || pbox.bottom < cbox.top || pbox.top > cbox.bottom)){
      // collect
      removeActor(c);
      coins.splice(i,1);
      score += 5;
      scoreEl.textContent = score;
      // small pop effect
      flashScore();
    } else if(c.x < -120){
      removeActor(c);
      coins.splice(i,1);
    }
  }

  // continue loop
  requestAnimationFrame(loop);
}

// Quick visual score flash
function flashScore(){
  scoreEl.animate([{transform:'scale(1)'},{transform:'scale(1.3)'},{transform:'scale(1)'}],{duration:300});
}

// Make player jump on click (mobile)
gameArea.addEventListener('click', () => {
  if(gameRunning) jump();
});

// initial overlay show
overlay.classList.remove('hid');
overlayTitle.textContent = 'Welcome to Mini Runner';
overlaySub.innerHTML = 'Select character and press <strong>Start</strong>. Use <strong>Space</strong> or <strong>Up Arrow</strong> to jump.';

// Accessibility: disable selection
document.body.style.userSelect = 'none';
