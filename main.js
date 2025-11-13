// --- Variables Globales ---
const raycaster = new THREE.Raycaster();
const mouse = new THREE.Vector2();
const clickableObjects = [];
let isControlsActive = true; 
let controls;

// --- Verificar si debe abrirse la ventana de Projects al cargar ---
document.addEventListener('DOMContentLoaded', function() {
    if (localStorage.getItem('openProjectsWindow') === 'true') {
        // Abrir ventana de Projects automáticamente
        setTimeout(function() {
            openWindows98Window("Projects");
            localStorage.removeItem('openProjectsWindow'); // Limpiar la bandera
        }, 1000);
    }
});

// Escena, cámara y renderer
let scene, camera, renderer, model;

// Variables de Movimiento
let moveForward = false,
    moveBackward = false,
    moveLeft = false,
    moveRight = false,
    canJump = false;

let velocity = new THREE.Vector3();
let prevTime = performance.now();

// Constantes de Movimiento
const JUMP_VELOCITY = 5;
const GRAVITY = 9.8 * 5.0;
const DAMPING = 10.0;
const BASE_SPEED = 7;

// NOMBRES EXACTOS DE TUS MALLAS INTERACTIVAS
const INTERACTIVE_MESH_NAMES = ["Skills", "Merits", "Education", "Projects", "Profile"];

// --- Función Global para Cerrar Ventanas ---
function closeWindows98Window(windowElement) {
    if (windowElement) {
        windowElement.style.display = 'none';
    }
}

// --- FUNCIONES PARA PROYECTOS ---
function openModels3D() {
    // Cerrar todas las ventanas
    closeAllWindows();
    
    // Redirigir al nuevo archivo HTML
    window.location.href = "index2.html";
}

function openOtherProjects() {
    // Aquí puedes agregar la funcionalidad para otros proyectos
    alert("Próximamente: Otros proyectos");
}

function closeAllWindows() {
    const windows = document.querySelectorAll('.window-body');
    windows.forEach(window => {
        window.style.display = 'none';
    });
}

// --- Listeners de Movimiento (Teclado) ---
document.addEventListener("keydown", (event) => {
    if (!isControlsActive) return;
    switch (event.code) {
        case "KeyW": case "ArrowUp": moveForward = true; break;
        case "KeyA": case "ArrowLeft": moveLeft = true; break;
        case "KeyS": case "ArrowDown": moveBackward = true; break;
        case "KeyD": case "ArrowRight": moveRight = true; break;
        case "Space":
            if (canJump) velocity.y += JUMP_VELOCITY;
            canJump = false;
            break;
        case "Escape":
            if (controls && controls.isLocked) {
                controls.unlock();
            }
            break;
    }
});

document.addEventListener("keyup", (event) => {
    if (!isControlsActive) return;
    switch (event.code) {
        case "KeyW": case "ArrowUp": moveForward = false; break;
        case "KeyA": case "ArrowLeft": moveLeft = false; break;
        case "KeyS": case "ArrowDown": moveBackward = false; break;
        case "KeyD": case "ArrowRight": moveRight = false; break;
    }
});

// --- Función Principal de Inicialización de Three.js ---
function init3D() {
    console.log("🚀 Inicializando Three.js y cargando modelo...");

    // 1. Escena, cámara y renderer
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x111111);

    camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    renderer = new THREE.WebGLRenderer({ antialias: true });
    renderer.setSize(window.innerWidth, window.innerHeight);
    document.body.appendChild(renderer.domElement);
    
    renderer.domElement.addEventListener('contextmenu', (e) => e.preventDefault(), false);

    // 2. PointerLockControls
    controls = new THREE.PointerLockControls(camera, document.body);
    scene.add(controls.getObject());

    // Eventos de PointerLock
    controls.addEventListener('lock', function() {
        isControlsActive = true;
        document.getElementById('hud').textContent = "POV: ACTIVO";
    });

    controls.addEventListener('unlock', function() {
        isControlsActive = false;
        document.getElementById('hud').textContent = "POV: INACTIVO - Haz clic";
    });

    // Activar controls solo con clic en áreas vacías
    renderer.domElement.addEventListener('click', function(event) {
        // Solo activar POV si no se hizo clic en un objeto interactivo
        if (!controls.isLocked) {
            mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
            mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;
            
            raycaster.setFromCamera(mouse, camera);
            const intersects = raycaster.intersectObjects(clickableObjects, true);
            
            // Solo activar POV si NO se hizo clic en un objeto interactivo
            if (intersects.length === 0) {
                controls.lock();
            }
        }
    });

    // 3. Luces y Configuración de Cámara
    const hemi = new THREE.HemisphereLight(0xffffff, 0x444444, 0.6);
    hemi.position.set(0, 50, 0);
    scene.add(hemi);
    const dirLight = new THREE.DirectionalLight(0xffffff, 0.8);
    dirLight.position.set(5, 10, 7.5);
    scene.add(dirLight);

    controls.getObject().position.set(1.3, 1.6, 1.2);

    // 4. Carga del Modelo 3D
    const loader = new THREE.GLTFLoader();
    const desiredMaxSize = 6.5;

    loader.load(
        "./assets/modelo.glb",
        (gltf) => {
            model = gltf.scene;

            const box = new THREE.Box3().setFromObject(model);
            const size = box.getSize(new THREE.Vector3());
            const maxDim = Math.max(size.x, size.y, size.z);
            const scaleFactor = maxDim > 0 ? desiredMaxSize / maxDim : 1.0;
            model.scale.setScalar(scaleFactor);

            const boxScaled = new THREE.Box3().setFromObject(model);
            const center = boxScaled.getCenter(new THREE.Vector3());
            model.position.sub(center);

            const boxAfter = new THREE.Box3().setFromObject(model);
            const minY = boxAfter.min.y;
            model.position.y -= minY;

            scene.add(model);
            console.log("✅ Modelo cargado.");

            model.traverse((child) => {
                if (child.isMesh) {
                    if (INTERACTIVE_MESH_NAMES.includes(child.name)) {
                        clickableObjects.push(child);
                    }
                    if (child.name === "pantallaxd") {
                         const textureLoader = new THREE.TextureLoader();
                         textureLoader.load(
                            "./textures/windows_desktop.jpg",
                            (screenTexture) => {
                                const materialsToUpdate = Array.isArray(child.material) ? child.material : [child.material];
                                materialsToUpdate.forEach((mat) => {
                                    mat.map = screenTexture;
                                    mat.emissiveMap = screenTexture;
                                    mat.emissive = new THREE.Color(0xffffff);
                                    mat.emissiveIntensity = 0.5;
                                    mat.needsUpdate = true;
                                });
                            }
                        );
                    }
                }
            });
        },
        undefined,
        (err) => console.error("❌ Error cargando modelo:", err)
    );

    // 5. Añadir Listeners y Animación
    window.addEventListener('mousedown', onDocumentMouseDown, false);
    animate();
}

// --- Listener para Raycasting (Detección de clic izquierdo para ÍCONOS) ---
function onDocumentMouseDown(event) {
    // Solo funciona cuando NO está en modo POV (cursor visible) y es clic izquierdo
    if (event.button !== 0) return;
    
    // Si está en modo POV, no hacer nada con los iconos
    if (controls.isLocked) return;

    // Actualizar posición del mouse para raycasting
    mouse.x = (event.clientX / window.innerWidth) * 2 - 1;
    mouse.y = -(event.clientY / window.innerHeight) * 2 + 1;

    raycaster.setFromCamera(mouse, camera);
    const intersects = raycaster.intersectObjects(clickableObjects, true);

    if (intersects.length > 0) {
        const clickedObject = intersects[0].object;
        console.log("¡Clic en el objeto 3D:", clickedObject.name); 
        openWindows98Window(clickedObject.name);
        event.stopPropagation(); // Evitar que active el POV
    }
}

// ---------- START / Menú ----------
const startBtn = document.getElementById("startBtn");
const menu = document.getElementById("menu");
const instructions = document.getElementById("instructions");
const hud = document.getElementById("hud");

startBtn.addEventListener("click", () => {
    menu.style.opacity = "0";

    init3D();

    setTimeout(() => {
        menu.style.display = "none";
        instructions.style.display = "block";
        hud.style.display = "block";
        hud.textContent = "POV: INACTIVO - Haz clic";
    }, 700);
});

// ---------- Animación (Movimiento WASD - CORREGIDO) ----------
function animate() {
    requestAnimationFrame(animate);

    if (!renderer || !isControlsActive) return;

    const time = performance.now();
    const delta = (time - prevTime) / 1000;
    prevTime = time;

    // 1. Aplicar Deceleración y Gravedad
    velocity.x -= velocity.x * DAMPING * delta;
    velocity.z -= velocity.z * DAMPING * delta;
    velocity.y -= GRAVITY * delta;

    // 2. MOVIMIENTO CORREGIDO - Usar los métodos directos de PointerLockControls
    if (moveForward) {
        controls.moveForward(3 * delta);
    }
    if (moveBackward) {
        controls.moveForward(-3 * delta);
    }
    if (moveLeft) {
        controls.moveRight(-3 * delta);
    }
    if (moveRight) {
        controls.moveRight(3 * delta);
    }

    // 3. Movimiento Vertical (Y)
    controls.getObject().position.y += velocity.y * delta;

    // 4. Control de Piso
    const floorY = 1.6;
    if (controls.getObject().position.y < floorY) {
        velocity.y = 0;
        controls.getObject().position.y = floorY;
        canJump = true;
    }

    renderer.render(scene, camera);
}

// ---------- Resize ----------
window.addEventListener("resize", () => {
    if (camera && renderer) {
        camera.aspect = window.innerWidth / window.innerHeight;
        camera.updateProjectionMatrix();
        renderer.setSize(window.innerWidth, window.innerHeight);
    }
});

// ---------- LÓGICA DE VENTANAS 2D ----------
function openWindows98Window(iconMeshName) {
    let windowId;
    let windowTitle;
    
    const iconName = iconMeshName;

    switch (iconName) {
        case "Skills": 
            windowId = "win98-skills"; 
            windowTitle = "Skills"; 
            break;
        case "Merits": 
            windowId = "win98-merits"; 
            windowTitle = "Merits & Certificates"; 
            break;
        case "Education": 
            windowId = "win98-education"; 
            windowTitle = "Education"; 
            break;
        case "Projects": 
            windowId = "win98-projects"; 
            windowTitle = "Projects"; 
            break;
        case "Profile": 
            windowId = "win98-profile"; 
            windowTitle = "About Me"; 
            break;
        default: 
            console.warn("Icono 3D no reconocido:", iconMeshName); 
            return;
    }

    const targetWindow = document.getElementById(windowId);

    if (targetWindow) {
        targetWindow.style.display = 'block';
        const titleElement = targetWindow.querySelector('.title-bar-text');
        if (titleElement) { titleElement.textContent = windowTitle; }
        targetWindow.style.zIndex = 1000;
    } else {
        console.error(`ERROR: No se encontró el elemento HTML con la ID: ${windowId}`);
    }

    // --- AUTO ABRIR PROJECTS CUANDO VUELVE DE MODELOS 3D ---
window.addEventListener('load', function() {
    // Pequeño delay para asegurar que todo esté cargado
    setTimeout(function() {
        if (localStorage.getItem('openProjects') === 'true') {
            // Abrir la ventana de Projects
            const projectsWindow = document.getElementById('win98-projects');
            if (projectsWindow) {
                projectsWindow.style.display = 'block';
                projectsWindow.style.zIndex = 1000;
                
                // Actualizar el título por si acaso
                const titleElement = projectsWindow.querySelector('.title-bar-text');
                if (titleElement) {
                    titleElement.textContent = "Projects";
                }
                
                console.log("✅ Ventana de Projects abierta automáticamente");
            }
            
            // Limpiar la bandera
            localStorage.removeItem('openProjects');
        }
    }, 1000);
});
}