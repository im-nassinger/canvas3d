import { Camera, Renderer, parseOBJ } from '../src/index.ts';
import type { Mesh } from '../src/index.ts';
import { COLORS, SCENES } from './scenes.ts';
import type { Scene } from './scenes.ts';

const DRAG_RADIANS_PER_PIXEL = 0.01;
const IDLE_BEFORE_SPIN_MS = 1200;
const IDLE_SPIN_PER_FRAME = 0.005;
const TAP_MAX_PIXELS = 6;

const canvas = document.querySelector<HTMLCanvasElement>('#stage')!;
const sceneButtons = document.querySelector<HTMLElement>('#scenes')!;
const tipLine = document.querySelector<HTMLElement>('#tip')!;
const statsLine = document.querySelector<HTMLElement>('#stats')!;
const context = canvas.getContext('2d')!;

const renderer = new Renderer(context);
const camera = new Camera({ yaw: 0.6, distance: 3.5 });

let currentScene = SCENES[0];
let meshes: Mesh[] = [];
let seed = 1;
let dragging = false;
let dragTravel = 0;
let lastPointerX = 0;
let lastPointerY = 0;
let lastInteraction = -Infinity;

function selectScene(scene: Scene) {
    currentScene = scene;
    camera.pitch = scene.pitch;
    meshes = scene.build(seed);
    tipLine.textContent = scene.tip;
    renderButtons();
}

function renderButtons() {
    const buttons: HTMLElement[] = SCENES.map(scene => {
        const button = document.createElement('button');
        button.type = 'button';
        button.textContent = scene.name;
        button.classList.toggle('active', scene === currentScene);
        button.addEventListener('click', () => selectScene(scene));

        return button;
    });

    if (currentScene.name === 'Model') buttons.push(createFileButton());

    sceneButtons.replaceChildren(...buttons);
}

function createFileButton() {
    const label = document.createElement('label');
    label.className = 'open-file';
    label.textContent = 'Open .obj';

    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.obj';
    input.addEventListener('change', () => loadFile(input.files?.[0]));
    label.append(input);

    return label;
}

async function loadFile(file: File | undefined) {
    if (file === undefined) return;

    const text = await file.text();
    const model = parseOBJ(text).fit(1.2);
    model.color = COLORS[3];
    meshes = [model];
}

function resize() {
    const pixelRatio = Math.min(2, window.devicePixelRatio || 1);
    canvas.width = Math.round(canvas.clientWidth * pixelRatio);
    canvas.height = Math.round(canvas.clientHeight * pixelRatio);
    context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);
    renderer.resize(canvas.clientWidth, canvas.clientHeight);
}

function onPointerDown(event: PointerEvent) {
    canvas.setPointerCapture(event.pointerId);
    dragging = true;
    dragTravel = 0;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
}

function onPointerMove(event: PointerEvent) {
    if (!dragging) return;

    const deltaX = event.clientX - lastPointerX;
    const deltaY = event.clientY - lastPointerY;
    lastPointerX = event.clientX;
    lastPointerY = event.clientY;
    dragTravel += Math.abs(deltaX) + Math.abs(deltaY);

    camera.orbit(-deltaX * DRAG_RADIANS_PER_PIXEL, deltaY * DRAG_RADIANS_PER_PIXEL);
    lastInteraction = performance.now();
}

function onPointerUp() {
    if (!dragging) return;

    dragging = false;
    lastInteraction = performance.now();

    const wasTap = dragTravel < TAP_MAX_PIXELS;
    if (wasTap && currentScene.name === 'Terrain') {
        seed++;
        meshes = currentScene.build(seed);
    }
}

function frame(now: number) {
    const idleMs = now - lastInteraction;
    if (!dragging && idleMs > IDLE_BEFORE_SPIN_MS) camera.orbit(IDLE_SPIN_PER_FRAME, 0);

    currentScene.animate?.(meshes, now / 1000);

    renderer.clear();
    renderer.draw(meshes, camera);

    let faceCount = 0;
    for (const mesh of meshes) faceCount += mesh.faces.length;
    statsLine.textContent = `${faceCount} faces, ${renderer.drawnFaces} drawn after culling`;

    requestAnimationFrame(frame);
}

canvas.addEventListener('pointerdown', onPointerDown);
canvas.addEventListener('pointermove', onPointerMove);
canvas.addEventListener('pointerup', onPointerUp);
canvas.addEventListener('pointercancel', onPointerUp);

// Watches the canvas, not the window: the header changes height when the web font loads.
const resizeObserver = new ResizeObserver(resize);
resizeObserver.observe(canvas);

selectScene(SCENES[0]);
requestAnimationFrame(frame);
