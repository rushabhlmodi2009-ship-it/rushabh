// Simple Pong game
(() => {
  const canvas = document.getElementById('game');
  const ctx = canvas.getContext('2d');

  const W = canvas.width;
  const H = canvas.height;

  // Paddles
  const PADDLE_WIDTH = 12;
  const PADDLE_HEIGHT = 110;
  const PADDLE_MARGIN = 14;
  const PADDLE_SPEED = 6;

  const leftPaddle = {
    x: PADDLE_MARGIN,
    y: (H - PADDLE_HEIGHT) / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT,
    vy: 0
  };

  const rightPaddle = {
    x: W - PADDLE_MARGIN - PADDLE_WIDTH,
    y: (H - PADDLE_HEIGHT) / 2,
    width: PADDLE_WIDTH,
    height: PADDLE_HEIGHT
  };

  // Ball
  const ball = {
    x: W / 2,
    y: H / 2,
    r: 8,
    speed: 5,
    vx: 0,
    vy: 0
  };

  let score = { left: 0, right: 0 };
  let paused = false;
  let upPressed = false;
  let downPressed = false;
  const WIN_SCORE = 10;

  function resetBall(direction = null) {
    ball.x = W / 2;
    ball.y = H / 2;
    ball.speed = 5;
    // angle between -45 and 45 degrees
    const angle = (Math.random() * Math.PI / 4) - (Math.PI / 8);
    const dir = direction ? direction : (Math.random() < 0.5 ? -1 : 1);
    ball.vx = dir * ball.speed * Math.cos(angle);
    ball.vy = ball.speed * Math.sin(angle);
  }

  function drawNet() {
    ctx.fillStyle = 'rgba(255,255,255,0.08)';
    const step = 18;
    for (let y = 10; y < H; y += step) {
      ctx.fillRect(W / 2 - 1, y, 2, step * 0.6);
    }
  }

  function drawScore() {
    ctx.fillStyle = '#cfefff';
    ctx.font = '32px system-ui, Arial';
    ctx.textAlign = 'center';
    ctx.fillText(`${score.left}`, W / 4, 50);
    ctx.fillText(`${score.right}`, (W / 4) * 3, 50);
  }

  function draw() {
    // clear
    ctx.clearRect(0, 0, W, H);

    // background (subtle)
    // draw net
    ctx.save();
    drawNet();

    // paddles
    ctx.fillStyle = '#ffffff';
    // left
    roundRect(ctx, leftPaddle.x, leftPaddle.y, leftPaddle.width, leftPaddle.height, 6, true, false);
    // right
    roundRect(ctx, rightPaddle.x, rightPaddle.y, rightPaddle.width, rightPaddle.height, 6, true, false);

    // ball
    ctx.beginPath();
    ctx.fillStyle = '#00d1ff';
    ctx.arc(ball.x, ball.y, ball.r, 0, Math.PI * 2);
    ctx.fill();

    // score
    drawScore();

    ctx.restore();
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r);
    ctx.closePath();
    ctx.fill();
  }

  function update() {
    if (paused) return;

    // Left paddle keyboard movement
    if (upPressed) leftPaddle.y -= PADDLE_SPEED;
    if (downPressed) leftPaddle.y += PADDLE_SPEED;

    // Mouse movement handled in event
    // Clamp paddles inside canvas
    leftPaddle.y = clamp(leftPaddle.y, 0, H - leftPaddle.height);

    // Simple AI for right paddle: follow ball with limited speed
    const paddleCenter = rightPaddle.y + rightPaddle.height / 2;
    const diff = ball.y - paddleCenter;
    const aiSpeed = 4; // difficulty
    if (Math.abs(diff) > 8) {
      rightPaddle.y += Math.sign(diff) * Math.min(aiSpeed, Math.abs(diff));
      // clamp
      rightPaddle.y = clamp(rightPaddle.y, 0, H - rightPaddle.height);
    }

    // Move ball
    ball.x += ball.vx;
    ball.y += ball.vy;

    // Top/bottom collision
    if (ball.y - ball.r <= 0) {
      ball.y = ball.r;
      ball.vy = -ball.vy;
    } else if (ball.y + ball.r >= H) {
      ball.y = H - ball.r;
      ball.vy = -ball.vy;
    }

    // Left paddle collision
    if (ball.x - ball.r <= leftPaddle.x + leftPaddle.width) {
      if (ball.y >= leftPaddle.y && ball.y <= leftPaddle.y + leftPaddle.height) {
        // collided with left paddle
        reflectBall(leftPaddle, true);
      } else if (ball.x - ball.r < 0) {
        // right player scores
        score.right++;
        checkWin();
        resetBall(1); // send toward right scorer? We send to loser
      }
    }

    // Right paddle collision
    if (ball.x + ball.r >= rightPaddle.x) {
      if (ball.y >= rightPaddle.y && ball.y <= rightPaddle.y + rightPaddle.height) {
        // collided with right paddle
        reflectBall(rightPaddle, false);
      } else if (ball.x + ball.r > W) {
        // left player scores
        score.left++;
        checkWin();
        resetBall(-1);
      }
    }
  }

  function reflectBall(paddle, isLeft) {
    // Increase speed a little
    ball.speed = Math.min(12, ball.speed + 0.3);
    // Calculate relative intersection (-1 top, 0 center, 1 bottom)
    const paddleCenter = paddle.y + paddle.height / 2;
    const relativeIntersectY = (ball.y - paddleCenter) / (paddle.height / 2);
    const maxBounceAngle = Math.PI / 3; // 60 degrees
    const bounceAngle = relativeIntersectY * maxBounceAngle;
    const direction = isLeft ? 1 : -1; // after collision ball goes right if it hit left paddle

    ball.vx = direction * ball.speed * Math.cos(bounceAngle);
    ball.vy = ball.speed * Math.sin(bounceAngle);
    // Move ball out of paddle to avoid repeated collisions
    if (isLeft) {
      ball.x = leftPaddle.x + leftPaddle.width + ball.r + 0.5;
    } else {
      ball.x = rightPaddle.x - ball.r - 0.5;
    }
  }

  function checkWin() {
    if (score.left >= WIN_SCORE || score.right >= WIN_SCORE) {
      paused = true;
      // Simple alert with winner and reset
      const winner = score.left > score.right ? 'Left (You)' : 'Right (Computer)';
      setTimeout(() => {
        alert(`${winner} wins!\nScores — You: ${score.left}  Computer: ${score.right}`);
        score.left = 0;
        score.right = 0;
        resetBall();
        paused = false;
      }, 60);
    }
  }

  function loop() {
    update();
    draw();
    requestAnimationFrame(loop);
  }

  // helpers
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }

  // Input handling
  canvas.addEventListener('mousemove', (e) => {
    const rect = canvas.getBoundingClientRect();
    const mouseY = e.clientY - rect.top;
    leftPaddle.y = clamp(mouseY - leftPaddle.height / 2, 0, H - leftPaddle.height);
  });

  window.addEventListener('keydown', (e) => {
    if (e.code === 'ArrowUp') upPressed = true;
    if (e.code === 'ArrowDown') downPressed = true;
    if (e.code === 'Space') {
      paused = !paused;
      // prevent page from scrolling
      e.preventDefault();
    }
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'ArrowUp') upPressed = false;
    if (e.code === 'ArrowDown') downPressed = false;
  });

  // start
  resetBall();
  loop();

})();