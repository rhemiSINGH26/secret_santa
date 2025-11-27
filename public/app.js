// Secret Santa - Frontend App

// DOM Elements
const loginForm = document.getElementById('loginForm');
const usernameInput = document.getElementById('username');
const passwordInput = document.getElementById('password');
const errorDiv = document.getElementById('error');
const resultDiv = document.getElementById('result');
const letterContent = document.getElementById('letterContent');
const musicBtn = document.getElementById('musicBtn');
const bgMusic = document.getElementById('bgMusic');
const snowCanvas = document.getElementById('snow');
const confettiCanvas = document.getElementById('confetti');

let assignmentsData = null;
let isMusicPlaying = false;

// Load assignments data
async function loadAssignments() {
  try {
    const response = await fetch('./assignments.json');
    if (!response.ok) throw new Error('Failed to load assignments');
    assignmentsData = await response.json();
  } catch (error) {
    showError('Could not load assignments. Please contact the organizer.');
  }
}

// Show error message
function showError(message) {
  errorDiv.textContent = message;
  errorDiv.classList.remove('hidden');
}

// Hide error message
function hideError() {
  errorDiv.classList.add('hidden');
}

// Base64 to Uint8Array
function base64ToBytes(base64) {
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

// Derive encryption key from password
async function deriveKey(password, salt, iterations = 100000) {
  const encoder = new TextEncoder();
  const passwordKey = await crypto.subtle.importKey(
    'raw',
    encoder.encode(password),
    'PBKDF2',
    false,
    ['deriveBits', 'deriveKey']
  );
  
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt,
      iterations: iterations,
      hash: 'SHA-256'
    },
    passwordKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['decrypt']
  );
}

// Decrypt recipient name
async function decryptRecipient(user, password) {
  try {
    const salt = base64ToBytes(user.salt);
    const iv = base64ToBytes(user.iv);
    const ciphertext = base64ToBytes(user.ct);
    const iterations = user.iterations || 100000;
    
    const key = await deriveKey(password, salt, iterations);
    
    const decrypted = await crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv },
      key,
      ciphertext
    );
    
    const decoder = new TextDecoder();
    return decoder.decode(decrypted);
  } catch (error) {
    throw new Error('Incorrect password');
  }
}

// Handle login
loginForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  hideError();
  
  const username = usernameInput.value.trim();
  const password = passwordInput.value;
  
  if (!assignmentsData) {
    showError('Assignments not loaded yet. Please wait...');
    return;
  }
  
  // Find user
  const user = assignmentsData.users.find(u => 
    u.username.toLowerCase() === username.toLowerCase()
  );
  
  if (!user) {
    showError('Username not found');
    return;
  }
  
  try {
    // Decrypt recipient
    const recipientName = await decryptRecipient(user, password);
    
    // Show result
    showResult(user.name, recipientName);
    
    // Hide form
    loginForm.classList.add('hidden');
    
    // Fire confetti
    fireConfetti();
    
  } catch (error) {
    showError('Incorrect password');
  }
});

// Show result
function showResult(userName, recipientName) {
  const letterHTML = `
    <p>Hey <strong>${userName}</strong>! ❤️🎄</p>
    <p>Gather 'round the virtual fireplace, because it's time to unwrap the mystery! 🎁✨</p>
    <p>This Christmas, you've been chosen to sprinkle some extra magic on...</p>
    <p style="text-align: center; margin: 25px 0;">
      <span class="reveal-name">${recipientName}</span>
    </p>
    <p>Whether it's something silly, something sweet, or something that'll make them do a happy dance, let your creativity shine! 🌟</p>
    <p>Remember, the best gifts come from the heart—or at least from a really good online sale. 😄</p>
    <p class="signature">Sending lots of love, laughter, and a whole blizzard of holiday hugs,<br>Your Secret Santa Family Crew ✨</p>
  `;
  
  letterContent.innerHTML = letterHTML;
  resultDiv.classList.remove('hidden');
}

// Music toggle
musicBtn.addEventListener('click', () => {
  if (isMusicPlaying) {
    bgMusic.pause();
    musicBtn.textContent = '🔇';
    isMusicPlaying = false;
  } else {
    bgMusic.play().catch(() => {
      showError('Could not play music. Click the button again to try.');
    });
    musicBtn.textContent = '🔊';
    isMusicPlaying = true;
  }
});

// ===== SNOW ANIMATION =====
function initSnow() {
  const ctx = snowCanvas.getContext('2d');
  let width = window.innerWidth;
  let height = window.innerHeight;
  
  snowCanvas.width = width;
  snowCanvas.height = height;
  
  const snowflakes = [];
  const snowflakeCount = 50;
  
  for (let i = 0; i < snowflakeCount; i++) {
    snowflakes.push({
      x: Math.random() * width,
      y: Math.random() * height,
      radius: Math.random() * 3 + 1,
      speed: Math.random() * 1 + 0.5,
      wind: Math.random() * 0.5 - 0.25
    });
  }
  
  function animateSnow() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    
    snowflakes.forEach(flake => {
      ctx.beginPath();
      ctx.arc(flake.x, flake.y, flake.radius, 0, Math.PI * 2);
      ctx.fill();
      
      flake.y += flake.speed;
      flake.x += flake.wind;
      
      if (flake.y > height) {
        flake.y = -10;
        flake.x = Math.random() * width;
      }
      
      if (flake.x > width) flake.x = 0;
      if (flake.x < 0) flake.x = width;
    });
    
    requestAnimationFrame(animateSnow);
  }
  
  animateSnow();
  
  window.addEventListener('resize', () => {
    width = window.innerWidth;
    height = window.innerHeight;
    snowCanvas.width = width;
    snowCanvas.height = height;
  });
}

// ===== CONFETTI ANIMATION =====
function fireConfetti() {
  const ctx = confettiCanvas.getContext('2d');
  const width = window.innerWidth;
  const height = window.innerHeight;
  
  confettiCanvas.width = width;
  confettiCanvas.height = height;
  
  const pieces = [];
  const pieceCount = 100;
  const colors = ['#dc2626', '#f59e0b', '#16a34a', '#3b82f6', '#a855f7'];
  const gravity = 0.5;
  const friction = 0.99;
  
  for (let i = 0; i < pieceCount; i++) {
    pieces.push({
      x: width / 2,
      y: height / 2,
      vx: (Math.random() - 0.5) * 15,
      vy: (Math.random() - 0.5) * 15 - 5,
      rotation: Math.random() * 360,
      rotationSpeed: (Math.random() - 0.5) * 10,
      color: colors[Math.floor(Math.random() * colors.length)],
      size: Math.random() * 10 + 5,
      settled: false
    });
  }
  
  let animationRunning = true;
  
  function animateConfetti() {
    if (!animationRunning) return;
    
    ctx.clearRect(0, 0, width, height);
    
    let allSettled = true;
    
    pieces.forEach(piece => {
      if (!piece.settled) {
        piece.vy += gravity;
        piece.vx *= friction;
        piece.vy *= friction;
        
        piece.x += piece.vx;
        piece.y += piece.vy;
        piece.rotation += piece.rotationSpeed;
        
        if (piece.y >= height - 10) {
          piece.y = height - 10;
          piece.vy = 0;
          piece.vx *= 0.8;
          
          if (Math.abs(piece.vx) < 0.1) {
            piece.settled = true;
            piece.vx = 0;
          }
        }
        
        allSettled = false;
      }
      
      ctx.save();
      ctx.translate(piece.x, piece.y);
      ctx.rotate((piece.rotation * Math.PI) / 180);
      ctx.fillStyle = piece.color;
      ctx.fillRect(-piece.size / 2, -piece.size / 2, piece.size, piece.size);
      ctx.restore();
    });
    
    if (!allSettled) {
      requestAnimationFrame(animateConfetti);
    } else {
      setTimeout(() => {
        ctx.clearRect(0, 0, width, height);
      }, 2000);
    }
  }
  
  animateConfetti();
}

// Initialize
loadAssignments();
initSnow();
