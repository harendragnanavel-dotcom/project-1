// NEURAL MIRROR - Cognitive Interface
// 2045 Research Lab Protocol

import * as THREE from 'three';

// =============================================
// CONFIGURATION
// =============================================

const API_URL = 'http://localhost:8000';  // Change this when deploying

// =============================================
// GLOBAL STATE
// =============================================

let currentPhase = 1;
let sessionId = null;
let responses = [];
let timerInterval = null;
let currentQuestion = 0;
let archetypes = {};

const questions = [
    {
        id: 1,
        text: "A bat and a ball cost $1.10 in total. The bat costs $1.00 more than the ball. How much does the ball cost?",
        options: ["5 cents", "10 cents", "15 cents", "20 cents"],
        correct: 0
    },
    {
        id: 2,
        text: "If it takes 5 machines 5 minutes to make 5 widgets, how long would it take 100 machines to make 100 widgets?",
        options: ["5 minutes", "10 minutes", "50 minutes", "100 minutes"],
        correct: 0
    },
    {
        id: 3,
        text: "In a lake, there is a patch of lily pads. Every day, the patch doubles in size. If it takes 48 days for the patch to cover the entire lake, how long would it take for the patch to cover half the lake?",
        options: ["24 days", "36 days", "47 days", "48 days"],
        correct: 2
    }
];

// =============================================
// 3D CORE INITIALIZATION
// =============================================

function init3DCore() {
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0A0A0A);
    
    const camera = new THREE.PerspectiveCamera(75, 1, 0.1, 1000);
    camera.position.z = 5;
    
    const renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(400, 400);
    renderer.setPixelRatio(window.devicePixelRatio);
    
    const container = document.getElementById('three-core');
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    
    // Create core
    const geometry = new THREE.IcosahedronGeometry(1.5, 2);
    const material = new THREE.MeshPhongMaterial({
        color: 0x00F0FF,
        emissive: 0x004466,
        wireframe: true,
        transparent: true,
        opacity: 0.9
    });
    
    const core = new THREE.Mesh(geometry, material);
    scene.add(core);
    
    // Inner sphere
    const innerGeo = new THREE.SphereGeometry(0.8, 32, 32);
    const innerMat = new THREE.MeshBasicMaterial({
        color: 0x00F0FF,
        transparent: true,
        opacity: 0.15,
        wireframe: true
    });
    const innerSphere = new THREE.Mesh(innerGeo, innerMat);
    core.add(innerSphere);
    
    // Particles
    const particleGeo = new THREE.BufferGeometry();
    const particleCount = 2000;
    const particlePositions = new Float32Array(particleCount * 3);
    
    for (let i = 0; i < particleCount * 3; i += 3) {
        particlePositions[i] = (Math.random() - 0.5) * 30;
        particlePositions[i+1] = (Math.random() - 0.5) * 30;
        particlePositions[i+2] = (Math.random() - 0.5) * 30;
    }
    
    particleGeo.setAttribute('position', new THREE.BufferAttribute(particlePositions, 3));
    
    const particleMat = new THREE.PointsMaterial({
        color: 0x00F0FF,
        size: 0.05,
        transparent: true,
        opacity: 0.5
    });
    
    const particles = new THREE.Points(particleGeo, particleMat);
    scene.add(particles);
    
    // Lights
    const light1 = new THREE.PointLight(0x00F0FF, 1);
    light1.position.set(10, 10, 10);
    scene.add(light1);
    
    const light2 = new THREE.PointLight(0xFF2A6D, 0.5);
    light2.position.set(-10, -5, 5);
    scene.add(light2);
    
    const ambientLight = new THREE.AmbientLight(0x404040);
    scene.add(ambientLight);
    
    // Animation
    function animate() {
        requestAnimationFrame(animate);
        
        core.rotation.x += 0.002;
        core.rotation.y += 0.003;
        particles.rotation.y += 0.0005;
        particles.rotation.x += 0.0003;
        
        renderer.render(scene, camera);
    }
    
    animate();
    
    // Handle resize
    window.addEventListener('resize', () => {
        const width = container.clientWidth;
        const height = container.clientHeight;
        renderer.setSize(width, height);
        camera.aspect = width / height;
        camera.updateProjectionMatrix();
    });
}

// =============================================
// VOICE FEEDBACK
// =============================================

function speak(text) {
    const voiceText = document.getElementById('voice-text');
    voiceText.textContent = `ECHO: ${text}`;
    
    if ('speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        const utterance = new SpeechSynthesisUtterance(text);
        utterance.rate = 0.9;
        utterance.pitch = 0.8;
        utterance.voice = speechSynthesis.getVoices().find(v => v.name.includes('Google UK'));
        window.speechSynthesis.speak(utterance);
    }
}

// =============================================
// API CALLS
// =============================================

async function loadArchetypes() {
    try {
        const response = await fetch(`${API_URL}/api/archetypes`);
        archetypes = await response.json();
    } catch (error) {
        console.error('Failed to load archetypes:', error);
    }
}

async function calibrateIdentity(responses) {
    try {
        const response = await fetch(`${API_URL}/api/calibrate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(responses)
        });
        return await response.json();
    } catch (error) {
        console.error('Calibration failed:', error);
        return null;
    }
}

// =============================================
// UI UPDATES
// =============================================

function updateMetrics(metrics) {
    const metrics_map = {
        'Analytical Dominance': 'analytical',
        'Emotional Variance': 'emotional',
        'Innovation Flux': 'innovation',
        'Disruption Index': 'disruption',
        'Execution Velocity': 'velocity'
    };
    
    for (const [key, value] of Object.entries(metrics)) {
        const prefix = metrics_map[key];
        if (prefix) {
            document.getElementById(`${prefix}-value`).textContent = value;
            document.getElementById(`${prefix}-fill`).style.width = `${value}%`;
        }
    }
}

function updateDNA(dna) {
    const strand = document.getElementById('dna-strand');
    strand.innerHTML = '';
    const letters = ['A', 'E', 'I', 'D', 'V'];
    letters.forEach(letter => {
        const span = document.createElement('span');
        span.className = 'nucleotide';
        span.textContent = letter;
        strand.appendChild(span);
    });
}

function showArchetype(archetype) {
    document.getElementById('question-container').style.display = 'none';
    document.getElementById('archetype-container').style.display = 'block';
    document.getElementById('archetype-name').textContent = archetype.name;
    document.getElementById('archetype-desc').textContent = archetype.description;
    document.getElementById('archetype-mantra').textContent = `"${archetype.mantra}"`;
}

function startTimer(seconds) {
    const timer = document.getElementById('pressure-timer');
    const timerText = document.getElementById('timer-text');
    const progress = document.getElementById('timer-progress');
    
    timer.style.display = 'block';
    let timeLeft = seconds;
    
    const circumference = 339.292;
    
    if (timerInterval) clearInterval(timerInterval);
    
    timerInterval = setInterval(() => {
        timeLeft--;
        timerText.textContent = timeLeft;
        
        const offset = circumference * (1 - timeLeft / seconds);
        progress.style.strokeDashoffset = offset;
        
        if (timeLeft <= 5) {
            progress
