// ==========================================
// GALAXY PIXEL KART RACER - COSMIC EDITION
// Bug-Fixed Version with Space Theme
// ==========================================

const canvas = document.getElementById('game-canvas');
const ctx = canvas.getContext('2d');
canvas.width = 1200;
canvas.height = 800;

// ==========================================
// GAME STATE MANAGEMENT
// ==========================================

const GameState = {
    MENU: 'menu',
    RACING: 'racing',
    PAUSED: 'paused',
    FINISHED: 'finished'
};

let currentState = GameState.MENU;
let gameMode = 'single';
let selectedTrack = 'oval';
let selectedKarts = { p1: 'speed', p2: 'balanced' };

// ==========================================
// GAME SETTINGS
// ==========================================

const settings = {
    difficulty: 'medium',
    laps: 3,
    soundEnabled: true
};

const difficultyModifiers = {
    easy: { aiSpeed: 0.7, rubberBanding: 0.3 },
    medium: { aiSpeed: 0.85, rubberBanding: 0.5 },
    hard: { aiSpeed: 0.95, rubberBanding: 0.7 }
};

// ==========================================
// KART CONFIGURATIONS
// ==========================================

const kartTypes = {
    speed: {
        name: 'Nova Racer',
        color: '#ff0080',
        maxSpeed: 7.5,
        acceleration: 0.12,
        turnSpeed: 0.07,
        friction: 0.06,
        weight: 0.8
    },
    balanced: {
        name: 'Cosmos',
        color: '#00ffff',
        maxSpeed: 6.5,
        acceleration: 0.15,
        turnSpeed: 0.08,
        friction: 0.08,
        weight: 1.0
    },
    acceleration: {
        name: 'Photon Dart',
        color: '#00ff00',
        maxSpeed: 6.0,
        acceleration: 0.20,
        turnSpeed: 0.10,
        friction: 0.09,
        weight: 0.9
    },
    heavy: {
        name: 'Asteroid',
        color: '#ff00ff',
        maxSpeed: 7.0,
        acceleration: 0.10,
        turnSpeed: 0.06,
        friction: 0.05,
        weight: 1.5
    }
};

// ==========================================
// TRACK CONFIGURATIONS
// ==========================================

const tracks = {
    oval: {
        name: 'Nebula Ring',
        centerX: 600,
        centerY: 400,
        outerRadiusX: 500,
        outerRadiusY: 320,
        innerRadiusX: 300,
        innerRadiusY: 180,
        checkpoints: [
            { x: 600, y: 150 },
            { x: 900, y: 250 },
            { x: 1000, y: 400 },
            { x: 900, y: 550 },
            { x: 600, y: 650 },
            { x: 300, y: 550 },
            { x: 200, y: 400 },
            { x: 300, y: 250 }
        ],
        turboPads: [
            { x: 850, y: 400, angle: 0 },
            { x: 350, y: 400, angle: Math.PI }
        ],
        obstacles: []
    },
    figure8: {
        name: 'Infinity Void',
        centerX: 600,
        centerY: 400,
        segments: [
            { cx: 450, cy: 300, rx: 250, ry: 200 },
            { cx: 750, cy: 500, rx: 250, ry: 200 }
        ],
        checkpoints: [
            { x: 450, y: 150 },
            { x: 650, y: 250 },
            { x: 750, y: 350 },
            { x: 900, y: 500 },
            { x: 750, y: 650 },
            { x: 550, y: 550 },
            { x: 450, y: 450 },
            { x: 300, y: 300 }
        ],
        turboPads: [
            { x: 650, y: 400, angle: Math.PI / 4 }
        ],
        obstacles: [
            { x: 600, y: 380, width: 40, height: 40, type: 'asteroid' }
        ]
    },
    city: {
        name: 'Space Station',
        segments: [
            { x1: 200, y1: 150, x2: 1000, y2: 150, width: 100 },
            { x1: 1000, y1: 150, x2: 1000, y2: 650, width: 100 },
            { x1: 1000, y1: 650, x2: 200, y2: 650, width: 100 },
            { x1: 200, y1: 650, x2: 200, y2: 150, width: 100 }
        ],
        checkpoints: [
            { x: 300, y: 150 },
            { x: 600, y: 150 },
            { x: 900, y: 150 },
            { x: 1000, y: 300 },
            { x: 1000, y: 500 },
            { x: 900, y: 650 },
            { x: 600, y: 650 },
            { x: 300, y: 650 },
            { x: 200, y: 500 },
            { x: 200, y: 300 }
        ],
        turboPads: [
            { x: 600, y: 150, angle: 0 },
            { x: 600, y: 650, angle: Math.PI }
        ],
        obstacles: [
            { x: 500, y: 400, width: 60, height: 60, type: 'station' },
            { x: 700, y: 400, width: 60, height: 60, type: 'station' }
        ]
    }
};

let currentTrack = tracks[selectedTrack];

// ==========================================
// STAR FIELD (Background Animation)
// ==========================================

class Star {
    constructor() {
        this.reset();
    }
    
    reset() {
        this.x = Math.random() * canvas.width;
        this.y = Math.random() * canvas.height;
        this.z = Math.random() * 3;
        this.size = Math.random() * 2 + 1;
        this.speed = this.z * 0.5;
        this.color = ['#ffffff', '#00ffff', '#ff00ff'][Math.floor(Math.random() * 3)];
    }
    
    update(speedMultiplier = 1) {
        this.y += this.speed * speedMultiplier;
        if (this.y > canvas.height) {
            this.y = 0;
            this.x = Math.random() * canvas.width;
        }
    }
    
    draw() {
        ctx.fillStyle = this.color;
        ctx.globalAlpha = 0.8;
        ctx.fillRect(this.x, this.y, this.size, this.size);
        ctx.globalAlpha = 1;
    }
}

let stars = [];
for (let i = 0; i < 100; i++) {
    stars.push(new Star());
}

// ==========================================
// PARTICLE SYSTEM (Fixed memory leak)
// ==========================================

const MAX_PARTICLES = 200; // Limit particle count

class Particle {
    constructor(x, y, vx, vy, color, life, size = 3) {
        this.x = x;
        this.y = y;
        this.vx = vx;
        this.vy = vy;
        this.color = color;
        this.life = life;
        this.maxLife = life;
        this.size = size;
    }
    
    update() {
        this.x += this.vx;
        this.y += this.vy;
        this.vx *= 0.95;
        this.vy *= 0.95;
        this.life--;
    }
    
    draw() {
        const alpha = this.life / this.maxLife;
        ctx.fillStyle = this.color.replace(')', `, ${alpha})`).replace('rgb', 'rgba');
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        
        // Glow effect
        ctx.shadowBlur = 10;
        ctx.shadowColor = this.color;
        ctx.fillRect(this.x - this.size / 2, this.y - this.size / 2, this.size, this.size);
        ctx.shadowBlur = 0;
    }
    
    isDead() {
        return this.life <= 0;
    }
}

let particles = [];

function createDustParticles(x, y, angle, speed) {
    if (particles.length > MAX_PARTICLES) return; // Prevent memory leak
    
    for (let i = 0; i < 2; i++) {
        const offsetAngle = angle + Math.PI + (Math.random() - 0.5) * 0.5;
        const offsetSpeed = speed * 0.3 + Math.random() * 2;
        particles.push(new Particle(
            x + Math.cos(offsetAngle) * 15,
            y + Math.sin(offsetAngle) * 15,
            Math.cos(offsetAngle) * offsetSpeed,
            Math.sin(offsetAngle) * offsetSpeed,
            'rgb(100, 150, 255)',
            30,
            4 + Math.random() * 3
        ));
    }
}

function createSparkParticles(x, y) {
    if (particles.length > MAX_PARTICLES) return;
    
    for (let i = 0; i < 4; i++) {
        const angle = Math.random() * Math.PI * 2;
        const speed = Math.random() * 3 + 1;
        particles.push(new Particle(
            x,
            y,
            Math.cos(angle) * speed,
            Math.sin(angle) * speed,
            `rgb(255, ${Math.floor(Math.random() * 100 + 155)}, 255)`,
            20,
            2
        ));
    }
}

function createBoostParticles(x, y, angle) {
    if (particles.length > MAX_PARTICLES) return;
    
    for (let i = 0; i < 3; i++) {
        const offsetAngle = angle + Math.PI + (Math.random() - 0.5) * 0.3;
        particles.push(new Particle(
            x,
            y,
            Math.cos(offsetAngle) * 4,
            Math.sin(offsetAngle) * 4,
            `rgb(0, 255, ${Math.floor(Math.random() * 155 + 100)})`,
            25,
            5
        ));
    }
}

// ==========================================
// TIRE MARKS SYSTEM (Fixed memory leak)
// ==========================================

const MAX_TIRE_MARKS = 300; // Limit tire marks

class TireMark {
    constructor(x, y, angle, alpha = 0.5) {
        this.x = x;
        this.y = y;
        this.angle = angle;
        this.alpha = alpha;
        this.life = 300;
    }
    
    update() {
        this.life--;
        this.alpha = (this.life / 300) * 0.5;
    }
    
    draw(offsetX = 0, offsetY = 0) {
        ctx.save();
        ctx.globalAlpha = this.alpha;
        ctx.translate(this.x + offsetX, this.y + offsetY);
        ctx.rotate(this.angle);
        ctx.fillStyle = '#00ffff';
        ctx.shadowBlur = 5;
        ctx.shadowColor = '#00ffff';
        ctx.fillRect(-3, -6, 2, 12);
        ctx.fillRect(1, -6, 2, 12);
        ctx.shadowBlur = 0;
        ctx.restore();
    }
    
    isDead() {
        return this.life <= 0;
    }
}

let tireMarks = [];

// ==========================================
// KART CLASS (Bug fixed)
// ==========================================

class Kart {
    constructor(x, y, kartType, isPlayer = false, playerNum = 1) {
        this.x = x;
        this.y = y;
        this.width = 24;
        this.height = 32;
        
        const config = kartTypes[kartType];
        this.name = config.name;
        this.color = config.color;
        this.baseMaxSpeed = config.maxSpeed;
        this.baseAcceleration = config.acceleration;
        this.baseTurnSpeed = config.turnSpeed;
        this.baseFriction = config.friction;
        this.weight = config.weight;
        
        this.maxSpeed = this.baseMaxSpeed;
        this.acceleration = this.baseAcceleration;
        this.turnSpeed = this.baseTurnSpeed;
        this.friction = this.baseFriction;
        
        this.isPlayer = isPlayer;
        this.playerNum = playerNum;
        
        this.speed = 0;
        this.angle = Math.PI / 2;
        
        this.currentLap = 1;
        this.currentCheckpoint = 0;
        this.totalCheckpointsPassed = 0;
        this.finished = false;
        this.finishTime = 0;
        this.finishPosition = 0;
        
        this.activePowerup = null;
        this.powerupTimer = 0;
        this.invincible = false;
        this.shielded = false;
        
        this.targetCheckpoint = 0;
        this.aiThinkTimer = 0;
        this.aiPersonality = Math.random();
        
        this.driftCounter = 0;
    }
    
    update(keys1, keys2) {
        if (this.finished) return;
        
        if (this.isPlayer) {
            const keys = this.playerNum === 1 ? keys1 : keys2;
            this.handlePlayerInput(keys);
        } else {
            this.handleAI();
        }
        
        this.updatePowerups();
        
        // Movement
        this.x += Math.cos(this.angle) * this.speed;
        this.y += Math.sin(this.angle) * this.speed;
        
        // Friction
        if (this.speed > 0) {
            this.speed -= this.friction;
            if (this.speed < 0) this.speed = 0;
        } else if (this.speed < 0) {
            this.speed += this.friction;
            if (this.speed > 0) this.speed = 0;
        }
        
        // Create tire marks (limited)
        if (Math.abs(this.speed) > 3 && this.driftCounter % 3 === 0 && tireMarks.length < MAX_TIRE_MARKS) {
            tireMarks.push(new TireMark(this.x, this.y, this.angle));
        }
        this.driftCounter++;
        
        // Create dust particles (limited)
        if (Math.abs(this.speed) > 2 && Math.random() < 0.2) {
            createDustParticles(this.x, this.y, this.angle, this.speed);
        }
        
        this.checkCollisions();
        this.checkCheckpoints();
        this.checkPowerups();
        this.checkTurboPads();
    }
    
    handlePlayerInput(keys) {
        if (keys.up) {
            this.speed += this.acceleration;
            if (this.speed > this.maxSpeed) this.speed = this.maxSpeed;
        }
        
        if (keys.down) {
            this.speed -= this.acceleration * 1.5;
            if (this.speed < -this.maxSpeed * 0.5) this.speed = -this.maxSpeed * 0.5;
        }
        
        if (Math.abs(this.speed) > 0.5) {
            if (keys.left) {
                this.angle -= this.turnSpeed * (this.speed / this.maxSpeed);
            }
            if (keys.right) {
                this.angle += this.turnSpeed * (this.speed / this.maxSpeed);
            }
        }
    }
    
    handleAI() {
        this.aiThinkTimer++;
        
        const difficulty = difficultyModifiers[settings.difficulty];
        const target = currentTrack.checkpoints[this.targetCheckpoint];
        
        // Rubber-banding
        const players = karts.filter(k => k.isPlayer && !k.finished);
        if (players.length > 0) {
            const player = players[0];
            const playerProgress = player.totalCheckpointsPassed;
            const aiProgress = this.totalCheckpointsPassed;
            const progressDiff = aiProgress - playerProgress;
            
            let speedMod = 1;
            if (progressDiff > 3) {
                speedMod = 1 - difficulty.rubberBanding * 0.2;
            } else if (progressDiff < -3) {
                speedMod = 1 + difficulty.rubberBanding * 0.2;
            }
            
            const aiSpeedMult = difficulty.aiSpeed * speedMod + Math.sin(this.aiThinkTimer * 0.02) * 0.05 * this.aiPersonality;
            this.speed += this.acceleration * aiSpeedMult;
            if (this.speed > this.maxSpeed * aiSpeedMult) {
                this.speed = this.maxSpeed * aiSpeedMult;
            }
        }
        
        // Steering
        const dx = target.x - this.x;
        const dy = target.y - this.y;
        let targetAngle = Math.atan2(dy, dx);
        
        let angleDiff = targetAngle - this.angle;
        while (angleDiff > Math.PI) angleDiff -= Math.PI * 2;
        while (angleDiff < -Math.PI) angleDiff += Math.PI * 2;
        
        const steerStrength = Math.min(Math.abs(angleDiff), this.turnSpeed * 0.9);
        if (angleDiff > 0.1) {
            this.angle += steerStrength;
        } else if (angleDiff < -0.1) {
            this.angle -= steerStrength;
        }
        
        // Check if reached checkpoint
        const distance = Math.sqrt(dx * dx + dy * dy);
        if (distance < 70) {
            this.targetCheckpoint = (this.targetCheckpoint + 1) % currentTrack.checkpoints.length;
        }
    }
    
    updatePowerups() {
        if (this.activePowerup && this.powerupTimer > 0) {
            this.powerupTimer--;
            
            switch(this.activePowerup) {
                case 'boost':
                    this.maxSpeed = this.baseMaxSpeed * 1.5;
                    if (Math.random() < 0.3) {
                        createBoostParticles(this.x, this.y, this.angle);
                    }
                    break;
                case 'mega-boost':
                    this.maxSpeed = this.baseMaxSpeed * 2;
                    if (Math.random() < 0.5) {
                        createBoostParticles(this.x, this.y, this.angle);
                    }
                    break;
                case 'shield':
                    this.shielded = true;
                    break;
                case 'invincible':
                    this.invincible = true;
                    this.shielded = true;
                    break;
            }
            
            if (this.powerupTimer <= 0) {
                this.activePowerup = null;
                this.maxSpeed = this.baseMaxSpeed;
                this.shielded = false;
                this.invincible = false;
            }
        }
    }
    
    checkCollisions() {
        // Track-specific collision
        if (selectedTrack === 'oval') {
            this.checkOvalCollision();
        } else if (selectedTrack === 'figure8') {
            this.checkFigure8Collision();
        } else if (selectedTrack === 'city') {
            this.checkCityCollision();
        }
        
        // Obstacle collision
        if (currentTrack.obstacles) {
            currentTrack.obstacles.forEach(obs => {
                if (this.x > obs.x - obs.width / 2 && this.x < obs.x + obs.width / 2 &&
                    this.y > obs.y - obs.height / 2 && this.y < obs.y + obs.height / 2) {
                    if (!this.invincible) {
                        this.speed *= -0.5;
                        createSparkParticles(this.x, this.y);
                        playSound('collision');
                    }
                }
            });
        }
        
        // Kart collision
        karts.forEach(other => {
            if (other !== this && !other.finished) {
                const dx = this.x - other.x;
                const dy = this.y - other.y;
                const distance = Math.sqrt(dx * dx + dy * dy);
                
                if (distance < 30) {
                    if (!this.invincible && !other.invincible) {
                        const angle = Math.atan2(dy, dx);
                        this.x += Math.cos(angle) * 2;
                        this.y += Math.sin(angle) * 2;
                        this.speed *= 0.7;
                        createSparkParticles(this.x, this.y);
                        playSound('collision');
                    }
                }
            }
        });
    }
    
    checkOvalCollision() {
        const track = tracks.oval;
        const dx = this.x - track.centerX;
        const dy = this.y - track.centerY;
        
        const outerDist = (dx * dx) / (track.outerRadiusX * track.outerRadiusX) + 
                         (dy * dy) / (track.outerRadiusY * track.outerRadiusY);
        const innerDist = (dx * dx) / (track.innerRadiusX * track.innerRadiusX) + 
                         (dy * dy) / (track.innerRadiusY * track.innerRadiusY);
        
        if (outerDist > 1 || innerDist < 1) {
            if (!this.invincible) {
                this.speed *= 0.3;
                const angle = Math.atan2(dy, dx);
                if (outerDist > 1) {
                    this.x = track.centerX + Math.cos(angle) * track.outerRadiusX * 0.95;
                    this.y = track.centerY + Math.sin(angle) * track.outerRadiusY * 0.95;
                } else {
                    this.x = track.centerX + Math.cos(angle) * track.innerRadiusX * 1.05;
                    this.y = track.centerY + Math.sin(angle) * track.innerRadiusY * 1.05;
                }
                createSparkParticles(this.x, this.y);
                playSound('collision');
            }
        }
    }
    
    checkFigure8Collision() {
        const track = tracks.figure8;
        let onTrack = false;
        
        track.segments.forEach(seg => {
            const dx = this.x - seg.cx;
            const dy = this.y - seg.cy;
            const dist = (dx * dx) / (seg.rx * seg.rx) + (dy * dy) / (seg.ry * seg.ry);
            
            if (dist <= 1) {
                onTrack = true;
            }
        });
        
        if (!onTrack && !this.invincible) {
            this.speed *= 0.4;
            if (Math.random() < 0.1) {
                createSparkParticles(this.x, this.y);
            }
        }
    }
    
    checkCityCollision() {
        const margin = 50;
        if (this.x < 200 - margin || this.x > 1000 + margin || 
            this.y < 150 - margin || this.y > 650 + margin) {
            if (!this.invincible) {
                this.speed *= 0.3;
                this.x = Math.max(200 - margin, Math.min(1000 + margin, this.x));
                this.y = Math.max(150 - margin, Math.min(650 + margin, this.y));
                if (Math.random() < 0.1) {
                    createSparkParticles(this.x, this.y);
                }
            }
        }
    }
    
    checkCheckpoints() {
        const checkpoint = currentTrack.checkpoints[this.currentCheckpoint];
        const dx = this.x - checkpoint.x;
        const dy = this.y - checkpoint.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 60) {
            this.currentCheckpoint = (this.currentCheckpoint + 1) % currentTrack.checkpoints.length;
            this.totalCheckpointsPassed++;
            
            if (this.currentCheckpoint === 0 && this.totalCheckpointsPassed > currentTrack.checkpoints.length) {
                this.currentLap++;
                if (this.currentLap > settings.laps) {
                    if (!this.finished) { // Prevent duplicate finish
                        this.finished = true;
                        this.finishTime = gameTime;
                        playSound('finish');
                    }
                } else {
                    playSound('lap');
                }
            }
        }
    }
    
    checkPowerups() {
        powerups.forEach(powerup => {
            if (powerup.checkCollision(this)) {
                this.activePowerup = powerup.type;
                this.powerupTimer = powerup.duration;
                playSound('powerup');
            }
        });
    }
    
    checkTurboPads() {
        if (!currentTrack.turboPads) return;
        
        currentTrack.turboPads.forEach(pad => {
            const dx = this.x - pad.x;
            const dy = this.y - pad.y;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            if (distance < 40) {
                if (!this.activePowerup || this.activePowerup !== 'mega-boost') {
                    this.activePowerup = 'mega-boost';
                    this.powerupTimer = 90;
                    playSound('boost');
                }
            }
        });
    }
    
    draw(offsetX = 0, offsetY = 0) {
        ctx.save();
        ctx.translate(this.x + offsetX, this.y + offsetY);
        ctx.rotate(this.angle);
        
        // Invincibility rainbow effect
        if (this.invincible) {
            const rainbow = [
                '#ff0000', '#ff7700', '#ffff00', 
                '#00ff00', '#0000ff', '#ff00ff'
            ];
            const colorIndex = Math.floor(gameTime / 5) % rainbow.length;
            ctx.strokeStyle = rainbow[colorIndex];
            ctx.lineWidth = 4;
            ctx.shadowBlur = 15;
            ctx.shadowColor = rainbow[colorIndex];
            ctx.beginPath();
            ctx.arc(0, 0, 30, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
        
        // Shield effect
        if (this.shielded && !this.invincible) {
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.shadowBlur = 10;
            ctx.shadowColor = '#00ffff';
            ctx.beginPath();
            ctx.arc(0, 0, 25, 0, Math.PI * 2);
            ctx.stroke();
            ctx.shadowBlur = 0;
        }
        
        // Shadow
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(-this.width / 2 + 2, -this.height / 2 + 2, this.width, this.height);
        
        // Kart body with glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = this.color;
        ctx.fillStyle = this.color;
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, this.height);
        ctx.shadowBlur = 0;
        
        // Details
        ctx.fillStyle = '#000';
        ctx.fillRect(-this.width / 2, -this.height / 2, this.width, 6);
        ctx.fillRect(-this.width / 2, this.height / 2 - 6, this.width, 6);
        
        // Energy wheels
        const wheelGlow = ['#00ffff', '#ff00ff'][Math.floor(gameTime / 10) % 2];
        ctx.fillStyle = wheelGlow;
        ctx.shadowBlur = 5;
        ctx.shadowColor = wheelGlow;
        const wheelPositions = [
            { x: -this.width / 2 - 3, y: -this.height / 2 + 8 },
            { x: this.width / 2 - 1, y: -this.height / 2 + 8 },
            { x: -this.width / 2 - 3, y: this.height / 2 - 18 },
            { x: this.width / 2 - 1, y: this.height / 2 - 18 }
        ];
        wheelPositions.forEach(pos => {
            ctx.fillRect(pos.x, pos.y, 4, 10);
        });
        ctx.shadowBlur = 0;
        
        // Pilot
        const helmetColors = ['#ffff00', '#00ff00', '#ff00ff', '#00ffff'];
        const helmetColor = this.isPlayer ? helmetColors[this.playerNum - 1] : '#ff6600';
        ctx.fillStyle = helmetColor;
        ctx.fillRect(-6, -4, 12, 12);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(-5, 0, 10, 4);
        
        ctx.restore();
    }
}

// ==========================================
// POWER-UP CLASS
// ==========================================

class Powerup {
    constructor(x, y, type) {
        this.x = x;
        this.y = y;
        this.type = type;
        this.active = true;
        this.animFrame = 0;
        this.respawnTimer = 0;
        
        const durations = {
            'boost': 120,
            'shield': 180,
            'invincible': 150
        };
        this.duration = durations[type] || 120;
    }
    
    update() {
        this.animFrame += 0.1;
        
        if (!this.active) {
            this.respawnTimer++;
            if (this.respawnTimer > 300) {
                this.active = true;
                this.respawnTimer = 0;
            }
        }
    }
    
    draw(offsetX = 0, offsetY = 0) {
        if (!this.active) return;
        
        const bounce = Math.sin(this.animFrame) * 5;
        const rotation = this.animFrame;
        
        ctx.save();
        ctx.translate(this.x + offsetX, this.y + offsetY + bounce);
        ctx.rotate(rotation);
        
        // Powerup colors
        const colors = {
            'boost': '#00ffff',
            'shield': '#ff00ff',
            'invincible': '#ffff00'
        };
        
        const color = colors[this.type] || '#ffffff';
        
        // Glow box
        ctx.shadowBlur = 20;
        ctx.shadowColor = color;
        ctx.fillStyle = color;
        ctx.fillRect(-12, -12, 24, 24);
        
        // Border
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = 2;
        ctx.strokeRect(-12, -12, 24, 24);
        ctx.shadowBlur = 0;
        
        // Symbol
        ctx.fillStyle = '#000';
        ctx.font = '16px "Press Start 2P"';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        
        const symbols = {
            'boost': '⚡',
            'shield': '🛡',
            'invincible': '⭐'
        };
        
        ctx.fillText(symbols[this.type] || '?', 0, 0);
        
        ctx.restore();
    }
    
    checkCollision(kart) {
        if (!this.active) return false;
        
        const dx = kart.x - this.x;
        const dy = kart.y - this.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        
        if (distance < 30) {
            this.active = false;
            return true;
        }
        return false;
    }
}

// ==========================================
// GAME VARIABLES
// ==========================================

let karts = [];
let powerups = [];
let keys1 = { up: false, down: false, left: false, right: false };
let keys2 = { up: false, down: false, left: false, right: false };
let gameTime = 0;
let raceStarted = false;
let countdownActive = false;
let finishCheckExecuted = false; // Prevent multiple finish checks

// ==========================================
// AUDIO SYSTEM (Bug fixed)
// ==========================================

const audioContext = new (window.AudioContext || window.webkitAudioContext)();
let soundQueue = []; // Prevent too many oscillators

function playSound(type) {
    if (!settings.soundEnabled) return;
    
    // Limit concurrent sounds
    if (soundQueue.length > 5) return;
    
    try {
        const oscillator = audioContext.createOscillator();
        const gainNode = audioContext.createGain();
        
        oscillator.connect(gainNode);
        gainNode.connect(audioContext.destination);
        
        soundQueue.push(oscillator);
        
        switch(type) {
            case 'select':
                oscillator.frequency.setValueAtTime(600, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.2, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.1);
                setTimeout(() => soundQueue.shift(), 100);
                break;
                
            case 'start':
                oscillator.frequency.setValueAtTime(400, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.2);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.2);
                setTimeout(() => soundQueue.shift(), 200);
                break;
                
            case 'boost':
                oscillator.type = 'sawtooth';
                oscillator.frequency.setValueAtTime(200, audioContext.currentTime);
                oscillator.frequency.exponentialRampToValueAtTime(800, audioContext.currentTime + 0.3);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.3);
                setTimeout(() => soundQueue.shift(), 300);
                break;
                
            case 'collision':
                oscillator.type = 'square';
                oscillator.frequency.setValueAtTime(100, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.15, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.1);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.1);
                setTimeout(() => soundQueue.shift(), 100);
                break;
                
            case 'lap':
                oscillator.frequency.setValueAtTime(500, audioContext.currentTime);
                oscillator.frequency.setValueAtTime(700, audioContext.currentTime + 0.1);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.2);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.2);
                setTimeout(() => soundQueue.shift(), 200);
                break;
                
            case 'finish':
                [400, 500, 600, 800, 1000].forEach((freq, i) => {
                    const osc = audioContext.createOscillator();
                    const gain = audioContext.createGain();
                    osc.connect(gain);
                    gain.connect(audioContext.destination);
                    osc.frequency.setValueAtTime(freq, audioContext.currentTime + i * 0.12);
                    gain.gain.setValueAtTime(0.2, audioContext.currentTime + i * 0.12);
                    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + i * 0.12 + 0.3);
                    osc.start(audioContext.currentTime + i * 0.12);
                    osc.stop(audioContext.currentTime + i * 0.12 + 0.3);
                });
                setTimeout(() => soundQueue.shift(), 1000);
                break;
                
            case 'powerup':
                [800, 1000, 1200].forEach((freq, i) => {
                    const osc = audioContext.createOscillator();
                    const gain = audioContext.createGain();
                    osc.type = 'square';
                    osc.connect(gain);
                    gain.connect(audioContext.destination);
                    osc.frequency.setValueAtTime(freq, audioContext.currentTime + i * 0.05);
                    gain.gain.setValueAtTime(0.15, audioContext.currentTime + i * 0.05);
                    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + i * 0.05 + 0.1);
                    osc.start(audioContext.currentTime + i * 0.05);
                    osc.stop(audioContext.currentTime + i * 0.05 + 0.1);
                });
                setTimeout(() => soundQueue.shift(), 300);
                break;
                
            case 'countdown':
                oscillator.frequency.setValueAtTime(800, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.3, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.3);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.3);
                setTimeout(() => soundQueue.shift(), 300);
                break;
                
            case 'go':
                oscillator.frequency.setValueAtTime(1200, audioContext.currentTime);
                gainNode.gain.setValueAtTime(0.4, audioContext.currentTime);
                gainNode.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.5);
                oscillator.start(audioContext.currentTime);
                oscillator.stop(audioContext.currentTime + 0.5);
                setTimeout(() => soundQueue.shift(), 500);
                break;
        }
    } catch (e) {
        console.error('Audio error:', e);
    }
}

// ==========================================
// TRACK RENDERING (Galaxy Theme)
// ==========================================

function drawTrack(offsetX = 0, offsetY = 0) {
    // Draw starfield
    const playerKart = karts.find(k => k.isPlayer);
    const speedMultiplier = playerKart ? Math.abs(playerKart.speed) / 3 : 1;
    
    stars.forEach(star => {
        star.update(speedMultiplier);
        star.draw();
    });
    
    if (selectedTrack === 'oval') {
        drawOvalTrack(offsetX, offsetY);
    } else if (selectedTrack === 'figure8') {
        drawFigure8Track(offsetX, offsetY);
    } else if (selectedTrack === 'city') {
        drawCityTrack(offsetX, offsetY);
    }
    
    // Draw turbo pads
    if (currentTrack.turboPads) {
        currentTrack.turboPads.forEach(pad => {
            ctx.save();
            ctx.translate(pad.x + offsetX, pad.y + offsetY);
            ctx.rotate(pad.angle);
            
            const pulse = Math.sin(gameTime * 0.1) * 0.3 + 0.7;
            ctx.shadowBlur = 30;
            ctx.shadowColor = '#00ffff';
            ctx.fillStyle = `rgba(0, 255, 255, ${pulse})`;
            
            for (let i = 0; i < 3; i++) {
                ctx.fillRect(-30, -40 + i * 30, 60, 20);
            }
            
            ctx.strokeStyle = '#00ffff';
            ctx.lineWidth = 3;
            ctx.strokeRect(-30, -40, 60, 80);
            ctx.shadowBlur = 0;
            
            ctx.restore();
        });
    }
    
    // Draw obstacles
    if (currentTrack.obstacles) {
        currentTrack.obstacles.forEach(obs => {
            ctx.save();
            ctx.translate(obs.x + offsetX, obs.y + offsetY);
            
            // Rotating asteroid/station
            ctx.rotate(gameTime * 0.02);
            
            ctx.shadowBlur = 20;
            ctx.shadowColor = '#ff00ff';
            ctx.fillStyle = obs.type === 'station' ? '#8844ff' : '#666';
            ctx.fillRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height);
            
            ctx.strokeStyle = '#ff00ff';
            ctx.lineWidth = 2;
            ctx.strokeRect(-obs.width / 2, -obs.height / 2, obs.width, obs.height);
            ctx.shadowBlur = 0;
            
            // Details
            if (obs.type === 'station') {
                ctx.fillStyle = '#00ffff';
                for (let i = 0; i < 3; i++) {
                    for (let j = 0; j < 3; j++) {
                        if ((i + j) % 2 === 0) {
                            ctx.fillRect(-obs.width / 2 + 10 + i * 15, -obs.height / 2 + 10 + j * 15, 8, 8);
                        }
                    }
                }
            }
            
            ctx.restore();
        });
    }
}

function drawOvalTrack(offsetX, offsetY) {
    const track = tracks.oval;
    
    // Outer glow
    ctx.shadowBlur = 30;
    ctx.shadowColor = '#9d00ff';
    ctx.strokeStyle = '#9d00ff';
    ctx.lineWidth = 8;
    ctx.beginPath();
    ctx.ellipse(track.centerX + offsetX, track.centerY + offsetY, 
                track.outerRadiusX, track.outerRadiusY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    
    // Track surface
    ctx.fillStyle = '#1a1a3e';
    ctx.beginPath();
    ctx.ellipse(track.centerX + offsetX, track.centerY + offsetY, 
                track.outerRadiusX - 20, track.outerRadiusY - 20, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Inner void
    const gradient = ctx.createRadialGradient(
        track.centerX + offsetX, track.centerY + offsetY, track.innerRadiusX * 0.5,
        track.centerX + offsetX, track.centerY + offsetY, track.innerRadiusX
    );
    gradient.addColorStop(0, '#000000');
    gradient.addColorStop(0.5, '#1a002e');
    gradient.addColorStop(1, '#2d004e');
    
    ctx.fillStyle = gradient;
    ctx.beginPath();
    ctx.ellipse(track.centerX + offsetX, track.centerY + offsetY, 
                track.innerRadiusX, track.innerRadiusY, 0, 0, Math.PI * 2);
    ctx.fill();
    
    // Borders with glow
    ctx.shadowBlur = 15;
    ctx.shadowColor = '#00ffff';
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(track.centerX + offsetX, track.centerY + offsetY, 
                track.innerRadiusX, track.innerRadiusY, 0, 0, Math.PI * 2);
    ctx.stroke();
    
    ctx.beginPath();
    ctx.ellipse(track.centerX + offsetX, track.centerY + offsetY, 
                track.outerRadiusX - 20, track.outerRadiusY - 20, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    
    // Center line
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([15, 15]);
    const midRadiusX = (track.outerRadiusX + track.innerRadiusX) / 2;
    const midRadiusY = (track.outerRadiusY + track.innerRadiusY) / 2;
    ctx.beginPath();
    ctx.ellipse(track.centerX + offsetX, track.centerY + offsetY, 
                midRadiusX, midRadiusY, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    
    // Start/finish line
    ctx.shadowBlur = 10;
    for (let i = 0; i < 10; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#00ffff' : '#ff00ff';
        ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(585 + i * 10 + offsetX, 60 + offsetY, 10, 50);
    }
    ctx.shadowBlur = 0;
}

function drawFigure8Track(offsetX, offsetY) {
    const track = tracks.figure8;
    
    // Draw both loops
    track.segments.forEach((seg, index) => {
        // Outer glow
        ctx.shadowBlur = 25;
        ctx.shadowColor = index === 0 ? '#00ffff' : '#ff00ff';
        ctx.strokeStyle = ctx.shadowColor;
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.ellipse(seg.cx + offsetX, seg.cy + offsetY, 
                    seg.rx, seg.ry, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
        
        // Track surface
        ctx.fillStyle = '#1a1a3e';
        ctx.beginPath();
        ctx.ellipse(seg.cx + offsetX, seg.cy + offsetY, 
                    seg.rx - 20, seg.ry - 20, 0, 0, Math.PI * 2);
        ctx.fill();
        
        // Border
        ctx.shadowBlur = 15;
        ctx.shadowColor = index === 0 ? '#00ffff' : '#ff00ff';
        ctx.strokeStyle = ctx.shadowColor;
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(seg.cx + offsetX, seg.cy + offsetY, 
                    seg.rx - 20, seg.ry - 20, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.shadowBlur = 0;
    });
    
    // Start line
    ctx.shadowBlur = 10;
    for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#00ffff' : '#ff00ff';
        ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(430 + i * 10 + offsetX, 80 + offsetY, 10, 40);
    }
    ctx.shadowBlur = 0;
}

function drawCityTrack(offsetX, offsetY) {
    // Station floor
    ctx.fillStyle = '#0a0a2e';
    ctx.fillRect(200 + offsetX, 150 + offsetY, 800, 500);
    
    // Grid lines
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 1;
    ctx.globalAlpha = 0.3;
    
    for (let i = 0; i < 10; i++) {
        ctx.beginPath();
        ctx.moveTo(200 + i * 80 + offsetX, 150 + offsetY);
        ctx.lineTo(200 + i * 80 + offsetX, 650 + offsetY);
        ctx.stroke();
        
        ctx.beginPath();
        ctx.moveTo(200 + offsetX, 150 + i * 50 + offsetY);
        ctx.lineTo(1000 + offsetX, 150 + i * 50 + offsetY);
        ctx.stroke();
    }
    ctx.globalAlpha = 1;
    
    // Track markings
    ctx.strokeStyle = '#ff00ff';
    ctx.lineWidth = 2;
    ctx.setLineDash([15, 15]);
    ctx.strokeRect(250 + offsetX, 200 + offsetY, 700, 400);
    ctx.setLineDash([]);
    
    // Borders with glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#00ffff';
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 4;
    ctx.strokeRect(200 + offsetX, 150 + offsetY, 800, 500);
    ctx.shadowBlur = 0;
    
    // Start line
    ctx.shadowBlur = 10;
    for (let i = 0; i < 12; i++) {
        ctx.fillStyle = i % 2 === 0 ? '#00ffff' : '#ff00ff';
        ctx.shadowColor = ctx.fillStyle;
        ctx.fillRect(270 + i * 10 + offsetX, 140 + offsetY, 10, 30);
    }
    ctx.shadowBlur = 0;
}

// ==========================================
// GAME INITIALIZATION
// ==========================================

function initGame() {
    // Clean up previous game
    karts = [];
    powerups = [];
    particles = [];
    tireMarks = [];
    gameTime = 0;
    raceStarted = false;
    finishCheckExecuted = false;
    
    currentTrack = tracks[selectedTrack];
    
    // Starting positions
    const startX = currentTrack.checkpoints[0].x;
    const startY = currentTrack.checkpoints[0].y + 50;
    
    // Create player kart(s)
    karts.push(new Kart(startX, startY, selectedKarts.p1, true, 1));
    
    if (gameMode === 'two-player') {
        karts.push(new Kart(startX + 30, startY, selectedKarts.p2, true, 2));
    }
    
    // Create AI karts
    const aiKartTypes = ['speed', 'balanced', 'acceleration', 'heavy'];
    const numAI = gameMode === 'two-player' ? 2 : 3;
    
    for (let i = 0; i < numAI; i++) {
        const offset = gameMode === 'two-player' ? 60 + i * 30 : 40 + i * 30;
        karts.push(new Kart(
            startX - 20 + (i % 2) * 40, 
            startY + offset, 
            aiKartTypes[i % aiKartTypes.length], 
            false
        ));
    }
    
    // Initialize AI targets
    karts.forEach((kart, i) => {
        if (!kart.isPlayer) {
            kart.targetCheckpoint = Math.floor(i / 2) % currentTrack.checkpoints.length;
        }
    });
    
    // Spawn powerups
    spawnPowerups();
    
    // Start countdown
    startCountdown();
}

function spawnPowerups() {
    powerups = [];
    
    const numPowerups = 6;
    for (let i = 0; i < numPowerups; i++) {
        const checkpointIndex = Math.floor(i * currentTrack.checkpoints.length / numPowerups);
        const cp = currentTrack.checkpoints[checkpointIndex];
        
        const angle = Math.random() * Math.PI * 2;
        const distance = 80 + Math.random() * 40;
        const x = cp.x + Math.cos(angle) * distance;
        const y = cp.y + Math.sin(angle) * distance;
        
        const types = ['boost', 'shield', 'invincible'];
        const type = types[Math.floor(Math.random() * types.length)];
        
        powerups.push(new Powerup(x, y, type));
    }
}

function startCountdown() {
    countdownActive = true;
    let count = 3;
    
    const countdownEl = document.getElementById('countdown-screen');
    const numberEl = document.getElementById('countdown-number');
    
    countdownEl.classList.add('active');
    
    const interval = setInterval(() => {
        if (count > 0) {
            numberEl.textContent = count;
            playSound('countdown');
            count--;
        } else {
            numberEl.textContent = 'GO!';
            playSound('go');
            raceStarted = true;
            
            setTimeout(() => {
                countdownEl.classList.remove('active');
                countdownActive = false;
            }, 1000);
            
            clearInterval(interval);
        }
    }, 1000);
}

// ==========================================
// MAIN GAME LOOP (Bug Fixed)
// ==========================================

function gameLoop() {
    if (currentState === GameState.RACING && raceStarted) {
        gameTime++;
        
        // Update game objects
        karts.forEach(kart => kart.update(keys1, keys2));
        powerups.forEach(powerup => powerup.update());
        
        // Update particles (with limit)
        particles = particles.filter(p => {
            p.update();
            return !p.isDead();
        });
        
        // Update tire marks (with limit)
        tireMarks = tireMarks.filter(tm => {
            tm.update();
            return !tm.isDead();
        });
        
        // Check if all players finished (FIXED)
        const players = karts.filter(k => k.isPlayer);
        const allPlayersFinished = players.every(k => k.finished);
        
        if (allPlayersFinished && !finishCheckExecuted) {
            finishCheckExecuted = true; // Prevent multiple executions
            assignFinishPositions();
            setTimeout(() => {
                if (currentState === GameState.RACING) { // Double check state
                    currentState = GameState.FINISHED;
                    showFinishScreen();
                }
            }, 2000);
        }
        
        // Render
        if (gameMode === 'two-player') {
            renderSplitScreen();
        } else {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            drawTrack();
            tireMarks.forEach(tm => tm.draw());
            powerups.forEach(p => p.draw());
            particles.forEach(p => p.draw());
            karts.forEach(kart => kart.draw());
        }
        
        updateHUD();
    }
    
    requestAnimationFrame(gameLoop);
}

function renderSplitScreen() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    
    // Player 1 viewport (top half)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, canvas.width, canvas.height / 2);
    ctx.clip();
    
    const p1 = karts[0];
    const offset1X = canvas.width / 2 - p1.x;
    const offset1Y = canvas.height / 4 - p1.y;
    
    drawTrack(offset1X, offset1Y);
    tireMarks.forEach(tm => tm.draw(offset1X, offset1Y));
    powerups.forEach(p => p.draw(offset1X, offset1Y));
    particles.forEach(p => {
        ctx.save();
        ctx.translate(offset1X, offset1Y);
        p.draw();
        ctx.restore();
    });
    karts.forEach(kart => kart.draw(offset1X, offset1Y));
    
    ctx.restore();
    
    // Divider line with glow
    ctx.shadowBlur = 20;
    ctx.shadowColor = '#00ffff';
    ctx.strokeStyle = '#00ffff';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, canvas.height / 2);
    ctx.lineTo(canvas.width, canvas.height / 2);
    ctx.stroke();
    ctx.shadowBlur = 0;
    
    // Player 2 viewport (bottom half)
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, canvas.height / 2, canvas.width, canvas.height / 2);
    ctx.clip();
    
    const p2 = karts[1];
    const offset2X = canvas.width / 2 - p2.x;
    const offset2Y = 3 * canvas.height / 4 - p2.y;
    
    drawTrack(offset2X, offset2Y);
    tireMarks.forEach(tm => tm.draw(offset2X, offset2Y));
    powerups.forEach(p => p.draw(offset2X, offset2Y));
    particles.forEach(p => {
        ctx.save();
        ctx.translate(offset2X, offset2Y);
        p.draw();
        ctx.restore();
    });
    karts.forEach(kart => kart.draw(offset2X, offset2Y));
    
    ctx.restore();
}

function assignFinishPositions() {
    const finishedKarts = karts.filter(k => k.finished).sort((a, b) => a.finishTime - b.finishTime);
    finishedKarts.forEach((kart, index) => {
        if (kart.finishPosition === 0) {
            kart.finishPosition = index + 1;
        }
    });
}

// ==========================================
// HUD UPDATES
// ==========================================

function updateHUD() {
    updatePlayerHUD(karts[0], 1);
    if (gameMode === 'two-player' && karts[1]) {
        updatePlayerHUD(karts[1], 2);
    }
}

function updatePlayerHUD(player, playerNum) {
    if (!player) return;
    
    const prefix = `p${playerNum}`;
    
    // Lap
    const lapEl = document.getElementById(`${prefix}-lap`);
    if (lapEl) {
        lapEl.textContent = `${Math.min(player.currentLap, settings.laps)}/${settings.laps}`;
    }
    
    // Position
    const sortedKarts = [...karts].sort((a, b) => {
        if (a.finished && !b.finished) return -1;
        if (!a.finished && b.finished) return 1;
        if (a.currentLap !== b.currentLap) return b.currentLap - a.currentLap;
        return b.totalCheckpointsPassed - a.totalCheckpointsPassed;
    });
    const position = sortedKarts.indexOf(player) + 1;
    const suffix = ['th', 'st', 'nd', 'rd', 'th'][position] || 'th';
    
    const posEl = document.getElementById(`${prefix}-position`);
    if (posEl) {
        posEl.textContent = `${position}${suffix}`;
    }
    
    // Timer
    const elapsed = gameTime / 60;
    const minutes = Math.floor(elapsed / 60);
    const seconds = Math.floor(elapsed % 60);
    const decimal = Math.floor((elapsed % 1) * 10);
    
    const timerEl = document.getElementById(`${prefix}-timer`);
    if (timerEl) {
        timerEl.textContent = `${minutes}:${seconds.toString().padStart(2, '0')}.${decimal}`;
    }
    
    // Speed bar
    const speedPercent = Math.min((Math.abs(player.speed) / player.maxSpeed) * 100, 100);
    const speedBarEl = document.getElementById(`${prefix}-speed-bar`);
    if (speedBarEl) {
        speedBarEl.style.width = `${speedPercent}%`;
    }
    
    // Powerup
    const powerupEl = document.getElementById(`${prefix}-powerup`);
    if (powerupEl) {
        if (player.activePowerup) {
            const icons = {
                'boost': '⚡ BOOST',
                'mega-boost': '⚡⚡ MEGA',
                'shield': '🛡 SHIELD',
                'invincible': '⭐ STAR'
            };
            powerupEl.textContent = icons[player.activePowerup] || '';
        } else {
            powerupEl.textContent = '';
        }
    }
}

// ==========================================
// UI FUNCTIONS
// ==========================================

function showScreen(screenId) {
    document.querySelectorAll('.screen').forEach(s => s.classList.remove('active'));
    const screen = document.getElementById(screenId);
    if (screen) {
        screen.classList.add('active');
    }
}

function showFinishScreen() {
    const resultsDiv = document.getElementById('race-results');
    if (!resultsDiv) return;
    
    resultsDiv.innerHTML = '';
    
    const finishedKarts = karts.filter(k => k.finished).sort((a, b) => a.finishTime - b.finishTime);
    
    finishedKarts.forEach((kart, index) => {
        const position = index + 1;
        const elapsed = kart.finishTime / 60;
        const minutes = Math.floor(elapsed / 60);
        const seconds = Math.floor(elapsed % 60);
        const ms = Math.floor((elapsed % 1) * 100);
        
        const resultItem = document.createElement('div');
        resultItem.className = 'result-item';
        if (kart.isPlayer && position === 1) {
            resultItem.classList.add('winner');
        }
        
        const posText = position === 1 ? '🏆 1ST PLACE' : 
                       position === 2 ? '🥈 2ND PLACE' : 
                       position === 3 ? '🥉 3RD PLACE' : 
                       `${position}TH PLACE`;
        
        resultItem.innerHTML = `
            <p><strong>${kart.isPlayer ? `PLAYER ${kart.playerNum}` : 'AI'}</strong></p>
            <p>${posText}</p>
            <p>Time: ${minutes}:${seconds.toString().padStart(2, '0')}.${ms.toString().padStart(2, '0')}</p>
        `;
        
        resultsDiv.appendChild(resultItem);
    });
    
    document.getElementById('finish-screen').classList.add('active');
    document.getElementById('hud').classList.remove('active');
    canvas.style.display = 'none';
}

// ==========================================
// TRACK & KART PREVIEW RENDERING
// ==========================================

function drawTrackPreviews() {
    // Oval preview
    const ovalCanvas = document.getElementById('preview-oval');
    if (ovalCanvas) {
        const ovalCtx = ovalCanvas.getContext('2d');
        ovalCtx.save();
        ovalCtx.scale(0.4, 0.4);
        ovalCtx.fillStyle = '#0a0a1f';
        ovalCtx.fillRect(0, 0, 500, 375);
        ovalCtx.strokeStyle = '#00ffff';
        ovalCtx.lineWidth = 3;
        ovalCtx.beginPath();
        ovalCtx.ellipse(250, 187, 200, 128, 0, 0, Math.PI * 2);
        ovalCtx.stroke();
        ovalCtx.beginPath();
        ovalCtx.ellipse(250, 187, 120, 72, 0, 0, Math.PI * 2);
        ovalCtx.stroke();
        ovalCtx.restore();
    }
    
    // Figure-8 preview
    const fig8Canvas = document.getElementById('preview-figure8');
    if (fig8Canvas) {
        const fig8Ctx = fig8Canvas.getContext('2d');
        fig8Ctx.save();
        fig8Ctx.scale(0.4, 0.4);
        fig8Ctx.fillStyle = '#0a0a1f';
        fig8Ctx.fillRect(0, 0, 500, 375);
        fig8Ctx.strokeStyle = '#00ffff';
        fig8Ctx.lineWidth = 3;
        fig8Ctx.beginPath();
        fig8Ctx.ellipse(180, 120, 100, 80, 0, 0, Math.PI * 2);
        fig8Ctx.stroke();
        fig8Ctx.strokeStyle = '#ff00ff';
        fig8Ctx.beginPath();
        fig8Ctx.ellipse(320, 255, 100, 80, 0, 0, Math.PI * 2);
        fig8Ctx.stroke();
        fig8Ctx.restore();
    }
    
    // City preview
    const cityCanvas = document.getElementById('preview-city');
    if (cityCanvas) {
        const cityCtx = cityCanvas.getContext('2d');
        cityCtx.save();
        cityCtx.scale(0.4, 0.4);
        cityCtx.fillStyle = '#0a0a1f';
        cityCtx.fillRect(0, 0, 500, 375);
        cityCtx.strokeStyle = '#00ffff';
        cityCtx.lineWidth = 3;
        cityCtx.strokeRect(80, 60, 340, 255);
        cityCtx.restore();
    }
}

function drawKartPreviews() {
    document.querySelectorAll('.kart-preview').forEach((canvas) => {
        const ctx = canvas.getContext('2d');
        const kartType = canvas.parentElement.dataset.kart;
        if (!kartType) return;
        
        const config = kartTypes[kartType];
        if (!config) return;
        
        ctx.clearRect(0, 0, 100, 100);
        
        ctx.save();
        ctx.translate(50, 50);
        ctx.rotate(Math.PI / 4);
        ctx.scale(1.5, 1.5);
        
        // Glow
        ctx.shadowBlur = 15;
        ctx.shadowColor = config.color;
        ctx.fillStyle = config.color;
        ctx.fillRect(-12, -16, 24, 32);
        ctx.shadowBlur = 0;
        
        ctx.fillStyle = '#000';
        ctx.fillRect(-12, -16, 24, 6);
        
        ctx.fillStyle = '#00ffff';
        ctx.fillRect(-15, -8, 4, 10);
        ctx.fillRect(11, -8, 4, 10);
        ctx.fillRect(-15, 6, 4, 10);
        ctx.fillRect(11, 6, 4, 10);
        
        ctx.fillStyle = '#ffff00';
        ctx.fillRect(-6, -4, 12, 12);
        
        ctx.fillStyle = '#000';
        ctx.fillRect(-5, 0, 10, 4);
        
        ctx.restore();
    });
}

// ==========================================
// EVENT LISTENERS
// ==========================================

document.addEventListener('keydown', (e) => {
    // Player 1
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
        keys1.up = true;
        e.preventDefault();
    }
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        keys1.down = true;
        e.preventDefault();
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') {
        keys1.left = true;
        e.preventDefault();
    }
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') {
        keys1.right = true;
        e.preventDefault();
    }
    
    // Player 2
    if (e.key === 'i' || e.key === 'I') keys2.up = true;
    if (e.key === 'k' || e.key === 'K') keys2.down = true;
    if (e.key === 'j' || e.key === 'J') keys2.left = true;
    if (e.key === 'l' || e.key === 'L') keys2.right = true;
    
    // Pause
    if ((e.key === 'Escape' || e.key === 'p' || e.key === 'P') && currentState === GameState.RACING) {
        currentState = GameState.PAUSED;
        showScreen('pause-menu');
        playSound('select');
    }
});

document.addEventListener('keyup', (e) => {
    // Player 1
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') keys1.up = false;
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') keys1.down = false;
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') keys1.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') keys1.right = false;
    
    // Player 2
    if (e.key === 'i' || e.key === 'I') keys2.up = false;
    if (e.key === 'k' || e.key === 'K') keys2.down = false;
    if (e.key === 'j' || e.key === 'J') keys2.left = false;
    if (e.key === 'l' || e.key === 'L') keys2.right = false;
});

// Menu buttons
document.getElementById('single-player-btn')?.addEventListener('click', () => {
    gameMode = 'single';
    showScreen('track-select');
    playSound('select');
});

document.getElementById('two-player-btn')?.addEventListener('click', () => {
    gameMode = 'two-player';
    const p2Select = document.getElementById('p2-kart-select');
    if (p2Select) p2Select.style.display = 'block';
    showScreen('track-select');
    playSound('select');
});

document.getElementById('settings-btn')?.addEventListener('click', () => {
    showScreen('settings-menu');
    playSound('select');
});

document.getElementById('settings-back-btn')?.addEventListener('click', () => {
    showScreen('main-menu');
    playSound('select');
});

document.getElementById('track-back-btn')?.addEventListener('click', () => {
    showScreen('main-menu');
    playSound('select');
});

// Settings
document.getElementById('difficulty-select')?.addEventListener('change', (e) => {
    settings.difficulty = e.target.value;
    playSound('select');
});

document.getElementById('laps-select')?.addEventListener('change', (e) => {
    settings.laps = parseInt(e.target.value);
    playSound('select');
});

document.getElementById('sound-select')?.addEventListener('change', (e) => {
    settings.soundEnabled = e.target.value === 'on';
    playSound('select');
});

// Track selection
document.querySelectorAll('.track-card').forEach(card => {
    card.addEventListener('click', () => {
        document.querySelectorAll('.track-card').forEach(c => c.classList.remove('selected'));
        card.classList.add('selected');
        selectedTrack = card.dataset.track;
        playSound('select');
        
        setTimeout(() => {
            showScreen('kart-select');
        }, 300);
    });
});

// Kart selection
document.querySelectorAll('#p1-kart-grid .kart-card').forEach(card => {
    card.addEventListener('click', () => {
        document.querySelectorAll('#p1-kart-grid .kart-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        selectedKarts.p1 = card.dataset.kart;
        playSound('select');
    });
});

document.querySelectorAll('#p2-kart-grid .kart-card').forEach(card => {
    card.addEventListener('click', () => {
        document.querySelectorAll('#p2-kart-grid .kart-card').forEach(c => c.classList.remove('active'));
        card.classList.add('active');
        selectedKarts.p2 = card.dataset.kart;
        playSound('select');
    });
});

document.getElementById('kart-confirm-btn')?.addEventListener('click', () => {
    const kartSelect = document.getElementById('kart-select');
    if (kartSelect) kartSelect.classList.remove('active');
    
    canvas.style.display = 'block';
    const hud = document.getElementById('hud');
    if (hud) hud.classList.add('active');
    
    if (gameMode === 'two-player') {
        const p2Hud = document.getElementById('p2-hud');
        if (p2Hud) p2Hud.style.display = 'flex';
    }
    
    currentState = GameState.RACING;
    initGame();
    playSound('start');
});

// Pause menu
document.getElementById('resume-btn')?.addEventListener('click', () => {
    currentState = GameState.RACING;
    const pauseMenu = document.getElementById('pause-menu');
    if (pauseMenu) pauseMenu.classList.remove('active');
    playSound('select');
});

document.getElementById('quit-btn')?.addEventListener('click', () => {
    currentState = GameState.MENU;
    const pauseMenu = document.getElementById('pause-menu');
    if (pauseMenu) pauseMenu.classList.remove('active');
    canvas.style.display = 'none';
    const hud = document.getElementById('hud');
    if (hud) hud.classList.remove('active');
    showScreen('main-menu');
    playSound('select');
});

// Finish screen
document.getElementById('restart-btn')?.addEventListener('click', () => {
    const finishScreen = document.getElementById('finish-screen');
    if (finishScreen) finishScreen.classList.remove('active');
    canvas.style.display = 'block';
    const hud = document.getElementById('hud');
    if (hud) hud.classList.add('active');
    currentState = GameState.RACING;
    initGame();
    playSound('start');
});

document.getElementById('menu-btn')?.addEventListener('click', () => {
    currentState = GameState.MENU;
    const finishScreen = document.getElementById('finish-screen');
    if (finishScreen) finishScreen.classList.remove('active');
    canvas.style.display = 'none';
    const hud = document.getElementById('hud');
    if (hud) hud.classList.remove('active');
    const p2Hud = document.getElementById('p2-hud');
    if (p2Hud) p2Hud.style.display = 'none';
    const p2Select = document.getElementById('p2-kart-select');
    if (p2Select) p2Select.style.display = 'none';
    showScreen('main-menu');
    playSound('select');
});

// ==========================================
// INITIALIZATION
// ==========================================

drawTrackPreviews();
drawKartPreviews();
gameLoop();