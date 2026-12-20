    
//Game.js
import { SoundEngine} from "./sound.js"
import { loadBestScore, saveBestScore} from "./storage.js"

const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");
const WIDTH = canvas.width;
const HEIGHT = canvas.height;
const ROOF_Y = HEIGHT - 92;

const scoreEl = document.getElementById("scoreVal");
const bestEl = document.getElementById("bestVal");
const  comboEl = document.getElementById("comboVal");
const livesEl = document.getElementById("livesVal");
const muteBtn = document.getElementById("mutebtn");
const pauseBtn = document.getElementById("pausebtn");
const overlay = document.getElementById("overlay");
const overlayTitle = document.getElementById("overlayTitle");
const overlayDesc = document.getElementById("overlayDesc");
const finalScoreText = document.getElementById("finalScoreText");
const startBtn = document.getElementById("startBtn");

const sound = new SoundEngine();
const GIFT_COLORS = ["#ff5964","#4be3ac","#ffd166","#5bc0eb","#c77dff"];

const state = {
    mode : "title", // "title" | "playing" | "paused" | "gameover"
    score: 0,
    bestScore : loadBestScore(),
    combo : 1,
    lives : 3,
    dropCooldown : 0,
    shakeTimer : 0,
    shakeIntensity : 0,
    sleigh: {
        x : WIDTH / 2,
        y : 92,
        vx : 0,
        width : 76,
        height : 28 
    },
    parcels : [],
    chimneys : [],
    particles : [],
    popups : [],
    stars: Array.from({length:48},(_,i)=> ({
        x: (i*173) % WIDTH,
        y: (i * 97)% (ROOF_Y - 40),
        r: i % 3 === o ? 2: 1.2,
        phase: i*0.7
    })),
    snow : Array.from({ length:55},(_,i)     => ({
         x: (i*131) % WIDTH,
         y: (i*89) % HEIGHT,
         r: 1.5 + ( i%3),
         vy : 28 + (i % 4) * 14,
         drift:((i% 5 ) - 2 ) * 8
    })),
    keys: {
        left: false,
        right: false,
    },
    pointerActive: false,
    pointerTargetX : null,
    elapsed: 0
};
function createChimneys() {
    const specs = [
        { x :140, w:68 , vx:78, dir:1},
        { x:400, w:64 , vx:-95, dir:-1},
        {x: 650 , w:68 , vx:84, dir:1},
    ];
    return specs.map((s) => ({
        x: s.x,
        w: s.w,
        h: 54,
        baseVx: s.vx,
        dir : s.dir,
        pulse:0,


    }));
}