
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const W = canvas.width;
const H = canvas.height;
const ground = 410;

let running = false;
let gameTime = 60;
let timerInterval = null;
let difficulty = "medium";
let keys = {};
let lastTime = 0;
let animationId = null;
let particles = [];

const cooldowns = {
    p: 0, i: 0, l: 0, k: 0, m: 0, o: 0
};

const cooldownMax = {
    p: 0.35,
    i: 3,
    l: 2,
    k: 2,
    m: 5,
    o: 1.2
};

function fighter(x, color, isBot = false) {
    return {
        x,
        y: ground,
        vx: 0,
        vy: 0,
        hp: 100,
        color,
        facing: isBot ? -1 : 1,
        isBot,
        onGround: true,
        attacking: "",
        attackTime: 0,
        stun: 0,
        invincible: 0,
        rollTime: 0,
        comboHit: 0,
        flash: 0,
        walkTime: 0,
        aiTimer: 0,
        jumpAttack: false
    };
}

let player = fighter(250, "#e7e7e7");
let bot = fighter(750, "#d83c32", true);

function setDifficulty(level) {
    difficulty = level;

    document.querySelectorAll(".difficulty button")
        .forEach(b => b.classList.remove("selected"));

    document.getElementById(level).classList.add("selected");
}

function startGame() {
    cancelAnimationFrame(animationId);
    clearInterval(timerInterval);

    player = fighter(250, "#e7e7e7");
    bot = fighter(750, "#d83c32");

    Object.keys(cooldowns).forEach(k => cooldowns[k] = 0);

    particles = [];
    gameTime = 60;
    running = true;
    lastTime = performance.now();

    document.getElementById("message").textContent = "CHIẾN ĐẤU!";
    document.getElementById("startBtn").style.display = "none";

    updateHUD();

    timerInterval = setInterval(() => {
        if (!running) return;

        gameTime--;
        document.getElementById("timer").textContent = gameTime;

        if (gameTime <= 0) {
            endGame();
        }
    }, 1000);

    animationId = requestAnimationFrame(loop);
}

function endGame() {
    running = false;
    clearInterval(timerInterval);

    let result = "HẾT GIỜ!";

    if (player.hp > bot.hp) result = "🏆 BẠN CHIẾN THẮNG!";
    if (player.hp < bot.hp) result = "💀 BOT CHIẾN THẮNG!";
    if (player.hp === bot.hp) result = "🤝 HÒA NHAU!";

    if (bot.hp <= 0) result = "🏆 BẠN ĐÃ HẠ GỤC BOT!";
    if (player.hp <= 0) result = "💀 BẠN ĐÃ BỊ HẠ GỤC!";

    document.getElementById("message").textContent = result;
    document.getElementById("startBtn").style.display = "block";
    document.getElementById("startBtn").textContent = "CHƠI LẠI";
}

function updateHUD() {
    document.getElementById("playerHealth").style.width =
        player.hp + "%";

    document.getElementById("botHealth").style.width =
        bot.hp + "%";

    document.getElementById("playerHP").textContent =
        Math.ceil(player.hp) + " / 100";

    document.getElementById("botHP").textContent =
        Math.ceil(bot.hp) + " / 100";

    document.getElementById("timer").textContent = gameTime;

    for (const k in cooldowns) {
        const el = document.getElementById("cd" + k.toUpperCase());

        if (cooldowns[k] <= 0) {
            el.textContent = "Sẵn sàng";
            el.style.color = "#8cff9e";
        } else {
            el.textContent = cooldowns[k].toFixed(1) + "s";
            el.style.color = "#ff9b70";
        }
    }
}

// ==============================
// ĐIỀU KHIỂN
// ==============================

document.addEventListener("keydown", e => {
    const key = e.key.toLowerCase();

    if ([" ", "arrowleft", "arrowright"].includes(key)) {
        e.preventDefault();
    }

    keys[key] = true;

    if (!running || e.repeat) return;

    if (key === " " && player.onGround) {
        player.vy = -15;
        player.onGround = false;
    }

    if (key === "p") attack(player, "p");
    if (key === "i") attack(player, "i");
    if (key === "l") attack(player, "l");
    if (key === "k") attack(player, "k");
    if (key === "m") attack(player, "m");
    if (key === "o") attack(player, "o");
});

document.addEventListener("keyup", e => {
    keys[e.key.toLowerCase()] = false;
});

function attack(f, type) {
    if (!running || f.hp <= 0) return;
    if (f.stun > 0 || f.rollTime > 0) return;
    if (cooldowns[type] > 0 && !f.isBot) return;
    if (f.attacking) return;

    const durations = {
        p: 0.23,
        i: 0.45,
        l: 0.35,
        k: 0.35,
        m: 0.65,
        o: 0.55
    };

    if (type === "i" && f.onGround) {
        f.vy = -13;
        f.onGround = false;
        f.jumpAttack = true;
    }

    if (type === "o") {
        f.rollTime = durations.o;
        f.invincible = 0.55;
        f.vx = f.facing * (f.isBot ? -1 : -1) * 13;
        f.attacking = "";
    } else {
        f.attacking = type;
        f.attackTime = durations[type];
        f.comboHit = 0;
    }

    if (!f.isBot) {
        cooldowns[type] = cooldownMax[type];
    }
}

// ==============================
// TẠO HIỆU ỨNG
// ==============================

function createParticles(x, y, color) {
    for (let i = 0; i < 9; i++) {
        particles.push({
            x, y,
            vx: (Math.random() - 0.5) * 8,
            vy: (Math.random() - 0.5) * 8,
            life: 0.35,
            color
        });
    }
}

function hit(attacker, target, damage, knockback) {
    if (target.hp <= 0 || target.invincible > 0) return;

    target.hp = Math.max(0, target.hp - damage);
    target.stun = 0.25;
    target.flash = 0.12;

    target.vx = attacker.facing * knockback;

    if (damage >= 15) {
        target.vy = -4;
    }

    createParticles(target.x, target.y - 55, "#ffe36e");

    updateHUD();

    if (target.hp <= 0) {
        endGame();
    }
}

// ==============================
// XỬ LÝ ĐÒN ĐÁNH
// ==============================

function resolveAttack(f, target) {
    if (!f.attacking || f.comboHit) return;

    const t = f.attackTime;
    let range = 85;
    let damage = 5;
    let knockback = 4;
    let attackY = 60;

    if (f.attacking === "p") {
        range = 85;
        damage = 6;
        knockback = 4;
    }

    if (f.attacking === "i") {
        range = 100;
        damage = 17;
        knockback = 7;
        attackY = 20;
    }

    if (f.attacking === "l") {
        range = 105;
        damage = 12;
        knockback = 6;
        attackY = 90;
    }

    if (f.attacking === "k") {
        range = 95;
        damage = 14;
        knockback = 7;
    }

    if (f.attacking === "m") {
        range = 110;
        damage = 5;
        knockback = 5;
    }

    const dx = target.x - f.x;
    const dy = Math.abs(target.y - f.y);

    const closeEnough =
        Math.abs(dx) < range &&
        Math.sign(dx) === f.facing &&
        dy < attackY + 60;

    if (!closeEnough) return;

    if (f.attacking === "m") {
        const hitIndex = f.comboHit;
        hit(f, target, damage, knockback);
        f.comboHit++;

        if (hitIndex < 3) {
            setTimeout(() => {
                if (running && target.hp > 0 && f.hp > 0) {
                    f.comboHit = 0;
                    resolveAttack(f, target);
                }
            }, 120);
        }
    } else {
        hit(f, target, damage, knockback);
        f.comboHit = 1;
    }
}

// ==============================
// BOT THÔNG MINH
// ==============================

function botAI(dt) {
    if (bot.hp <= 0 || bot.stun > 0) return;

    const dx = player.x - bot.x;
    const distance = Math.abs(dx);

    bot.facing = dx > 0 ? 1 : -1;

    let speed = 2.2;
    let reaction = 1.2;
    let attackChance = 0.025;

    if (difficulty === "easy") {
        speed = 1.5;
        reaction = 2.5;
        attackChance = 0.012;
    }

    if (difficulty === "medium") {
        speed = 2.4;
        reaction = 1.2;
        attackChance = 0.035;
    }

    if (difficulty === "hard") {
        speed = 3.5;
        reaction = 0.4;
        attackChance = 0.065;
    }

    bot.aiTimer -= dt;

    if (bot.aiTimer <= 0) {
        bot.aiTimer = reaction * (0.5 + Math.random());

        if (distance > 115) {
            bot.vx = bot.facing * speed;
        } else {
            bot.vx *= 0.5;

            if (Math.random() < attackChance * 30) {
                const choices = ["p", "k", "l", "m"];

                if (difficulty === "hard") {
                    choices.push("i", "i", "m");
                }

                attack(bot, choices[
                    Math.floor(Math.random() * choices.length)
                ]);
            }
        }

        if (
            difficulty !== "easy" &&
            player.attacking &&
            distance < 120 &&
            Math.random() < (difficulty === "hard" ? 0.55 : 0.2)
        ) {
            attack(bot, "o");
        }

        if (difficulty === "hard" && distance > 160 &&
            Math.random() < 0.15 && bot.onGround) {
            bot.vy = -12;
            bot.onGround = false;
        }
    }

    if (distance > 110 && bot.aiTimer > 0) {
        bot.vx = bot.facing * speed;
    }
}

// ==============================
// CẬP NHẬT NHÂN VẬT
// ==============================

function updateFighter(f, target, dt) {
    f.stun = Math.max(0, f.stun - dt);
    f.invincible = Math.max(0, f.invincible - dt);
    f.flash = Math.max(0, f.flash - dt);

    if (f.attacking) {
        f.attackTime -= dt;

        if (f.attackTime <= 0) {
            f.attacking = "";
        }
    }

    if (f.rollTime > 0) {
        f.rollTime -= dt;
        f.vx *= Math.pow(0.08, dt);
    }

    if (!f.isBot && f.stun <= 0 && f.rollTime <= 0) {
        if (keys["a"]) {
            f.vx = -4.5;
        } else if (keys["d"]) {
            f.vx = 4.5;
        } else {
            f.vx *= Math.pow(0.015, dt);
        }

        if (f.attacking) {
            f.vx *= 0.8;
        }
    }

    f.vy += 30 * dt;
    f.x += f.vx * dt * 60;
    f.y += f.vy * dt * 60;

    if (f.y >= ground) {
        f.y = ground;
        f.vy = 0;
        f.onGround = true;
        f.jumpAttack = false;
    }

    f.x = Math.max(45, Math.min(W - 45, f.x));

    if (!f.isBot && !f.attacking) {
        f.facing = target.x > f.x ? 1 : -1;
    }

    if (f.attacking) {
        resolveAttack(f, target);
    }
}

// ==============================
// VẼ RỪNG TRE
// ==============================

function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, H);
    sky.addColorStop(0, "#092b20");
    sky.addColorStop(0.65, "#235b32");
    sky.addColorStop(1, "#172c18");

    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, W, H);

    // Ánh sáng mặt trời
    const glow = ctx.createRadialGradient(
        500, 100, 10, 500, 100, 300
    );

    glow.addColorStop(0, "rgba(213,255,145,0.25)");
    glow.addColorStop(1, "rgba(213,255,145,0)");

    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    // Tre phía sau
    for (let i = 0; i < 22; i++) {
        const x = i * 50 - 10;
        const h = 220 + (i % 4) * 35;

        ctx.fillStyle = i % 2 ? "#174c2a" : "#216038";
        ctx.fillRect(x, ground - h, 13, h);

        ctx.strokeStyle = "#5c934a";
        ctx.lineWidth = 2;

        for (let y = ground - h + 20; y < ground; y += 45) {
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x + 13, y);
            ctx.stroke();
        }

        // Lá tre
        ctx.strokeStyle = "#8dbd55";
        ctx.lineWidth = 2;

        for (let j = 0; j < 4; j++) {
            const ly = ground - h + j * 40;

            ctx.beginPath();
            ctx.moveTo(x + 6, ly);
            ctx.lineTo(x - 22, ly - 18);
            ctx.stroke();

            ctx.beginPath();
            ctx.moveTo(x + 6, ly);
            ctx.lineTo(x + 32, ly - 24);
            ctx.stroke();
        }
    }

    // Sương mù
    ctx.fillStyle = "rgba(190,230,180,0.09)";
    ctx.fillRect(0, 330, W, 80);

    // Mặt đất
    ctx.fillStyle = "#263c1c";
    ctx.fillRect(0, ground + 5, W, H - ground);

    ctx.strokeStyle = "#698f3e";
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, ground + 5);
    ctx.lineTo(W, ground + 5);
    ctx.stroke();

    // Cỏ
    for (let i = 0; i < 100; i++) {
        const x = (i * 79) % W;
        ctx.strokeStyle = "#648a36";
        ctx.beginPath();
        ctx.moveTo(x, ground + 15);
        ctx.lineTo(x - 5, ground + 5);
        ctx.stroke();
    }
}

// ==============================
// VẼ VÕ SĨ
// ==============================

function drawFighter(f) {
    const x = f.x;
    const y = f.y;
    const dir = f.facing;

    const jumping = !f.onGround;
    const rolling = f.rollTime > 0;
    const attacking = f.attacking;

    ctx.save();
    ctx.translate(x, y);

    // Bóng
    ctx.fillStyle = "rgba(0,0,0,0.35)";
    ctx.beginPath();
    ctx.ellipse(0, 0, 35, 8, 0, 0, Math.PI * 2);
    ctx.fill();

    if (rolling) {
        ctx.rotate(Math.PI * 1.4);
    }

    // Hiệu ứng bị đánh
    if (f.flash > 0) {
        ctx.globalAlpha = 0.5 + Math.random() * 0.5;
    }

    // Chân
    ctx.lineCap = "round";
    ctx.lineWidth = 12;
    ctx.strokeStyle = "#292c32";

    ctx.beginPath();
    ctx.moveTo(-9, -38);
    ctx.lineTo(-15, -8);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(10, -38);

    if (attacking === "l") {
        ctx.lineTo(dir * 55, -15);
    } else {
        ctx.lineTo(15, -8);
    }

    ctx.stroke();

    // Thân áo
    ctx.fillStyle = f.color;
    ctx.fillRect(-19, -87, 38, 49);

    // Đai võ
    ctx.fillStyle = "#f0cb42";
    ctx.fillRect(-19, -54, 38, 5);

    // Đầu
    ctx.fillStyle = "#e6b78e";
    ctx.beginPath();
    ctx.arc(0, -103, 17, 0, Math.PI * 2);
    ctx.fill();

    // Tóc / khăn
    ctx.fillStyle = f.isBot ? "#151515" : "#222";
    ctx.beginPath();
    ctx.arc(0, -108, 17, Math.PI, Math.PI * 2);
    ctx.fill();

    // Mắt
    ctx.fillStyle = "#111";
    ctx.beginPath();
    ctx.arc(dir * 7, -104, 2, 0, Math.PI * 2);
    ctx.fill();

    // Tay sau
    ctx.strokeStyle = "#e6b78e";
    ctx.lineWidth = 10;

    ctx.beginPath();
    ctx.moveTo(-13, -78);
    ctx.lineTo(-dir * 30, -59);
    ctx.stroke();

    // Tay trước
    ctx.strokeStyle = "#e6b78e";
    ctx.lineWidth = 12;

    let armX = dir * 32;
    let armY = -60;

    if (attacking === "p") armX = dir * 65;
    if (attacking === "k") {
        armX = dir * 42;
        armY = -80;
    }
    if (attacking === "m") armX = dir * 70;
    if (attacking === "i") armX = dir * 35;

    ctx.beginPath();
    ctx.moveTo(13, -78);
    ctx.lineTo(armX, armY);
    ctx.stroke();

    ctx.fillStyle = "#e6b78e";
    ctx.beginPath();
    ctx.arc(armX, armY, 8, 0, Math.PI * 2);
    ctx.fill();

    // Vệt tốc độ
    if (attacking) {
        ctx.strokeStyle = "rgba(255,240,120,0.8)";
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(dir * 35, -65);
        ctx.lineTo(dir * 90, -65);
        ctx.stroke();
    }

    ctx.restore();
}

// ==============================
// HIỆU ỨNG HẠT
// ==============================

function drawParticles(dt) {
    particles.forEach(p => {
        p.x += p.vx;
        p.y += p.vy;
        p.life -= dt;

        ctx.globalAlpha = Math.max(0, p.life / 0.35);
        ctx.fillStyle = p.color;
        ctx.fillRect(p.x, p.y, 5, 5);
    });

    ctx.globalAlpha = 1;

    particles = particles.filter(p => p.life > 0);
}

// ==============================
// VÒNG LẶP GAME
// ==============================

function loop(now) {
    if (!running) return;

    const dt = Math.min((now - lastTime) / 1000, 0.04);
    lastTime = now;

    Object.keys(cooldowns).forEach(k => {
        cooldowns[k] = Math.max(0, cooldowns[k] - dt);
    });

    botAI(dt);

    updateFighter(player, bot, dt);
    updateFighter(bot, player, dt);

    ctx.clearRect(0, 0, W, H);

    drawBackground();

    // Vẽ nhân vật thấp hơn lên trước
    const fighters = [player, bot].sort((a, b) => a.y - b.y);

    fighters.forEach(drawFighter);

    drawParticles(dt);

    updateHUD();

    if (running) {
        animationId = requestAnimationFrame(loop);
    }
}

// Màn hình ban đầu
drawBackground();
drawFighter(player);
drawFighter(bot);
updateHUD();
