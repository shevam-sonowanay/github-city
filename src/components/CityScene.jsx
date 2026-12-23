import React, { useState, useMemo, useRef, useEffect } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import {
    OrbitControls,
    Html,
    Sparkles,
    Grid,
    Float,
    MeshReflectorMaterial,
    RoundedBox,
} from "@react-three/drei";
import { EffectComposer, Bloom, Vignette } from "@react-three/postprocessing";
import * as THREE from "three";

const THEMES = {
    cyberpunk: {
        name: "Cyberpunk",
        bg: "#03040a",
        ground: "#060916",
        grid: "#1e1b4b",
        palette: ["#151336", "#2e236c", "#7c3aed", "#db2777", "#ff2a6d"],
        rivalPalette: ["#0c192c", "#0369a1", "#0284c7", "#06b6d4", "#22d3ee"],
        accent: "#ff2a6d",
        secondary: "#05d9e8",
        isDark: true,
    },
    matrix: {
        name: "Emerald Matrix",
        bg: "#020806",
        ground: "#05120d",
        grid: "#064e3b",
        palette: ["#081410", "#065f46", "#059669", "#10b981", "#6ee7b7"],
        rivalPalette: ["#141408", "#854d0e", "#ca8a04", "#eab308", "#fef08a"],
        accent: "#10b981",
        secondary: "#38bdf8",
        isDark: true,
    },
    solar: {
        name: "Solar Flare",
        bg: "#0b0503",
        ground: "#140906",
        grid: "#431407",
        palette: ["#1c1917", "#7c2d12", "#d97706", "#f59e0b", "#fef08a"],
        rivalPalette: ["#1e1b4b", "#4338ca", "#6366f1", "#818cf8", "#c7d2fe"],
        accent: "#f59e0b",
        secondary: "#fb7185",
        isDark: true,
    },
    architect: {
        name: "Daylight Studio",
        bg: "#e2e8f0",
        ground: "#f1f5f9",
        grid: "#cbd5e1",
        palette: ["#cbd5e1", "#93c5fd", "#3b82f6", "#2563eb", "#1d4ed8"],
        rivalPalette: ["#e2e8f0", "#fda4af", "#f43f5e", "#e11d48", "#be123c"],
        accent: "#2563eb",
        secondary: "#0ea5e9",
        isDark: false,
    },
};

function useTechFacadeTexture(isDark) {
    return useMemo(() => {
        const canvas = document.createElement("canvas");
        canvas.width = 128;
        canvas.height = 256;
        const ctx = canvas.getContext("2d");

        ctx.fillStyle = isDark ? "#050811" : "#dbeafe";
        ctx.fillRect(0, 0, 128, 256);

        ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.12)" : "rgba(15, 23, 42, 0.14)";
        for (let x = 0; x <= 128; x += 32) {
            ctx.fillRect(x, 0, 2, 256);
        }

        for (let y = 6; y < 250; y += 10) {
            ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.05)" : "rgba(15, 23, 42, 0.08)";
            ctx.fillRect(0, y + 5, 128, 1);

            const bandActive = Math.random() > 0.22;
            for (let col = 0; col < 4; col++) {
                const wx = col * 32 + 5;
                if (bandActive && Math.random() > 0.25) {
                    ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.92)" : "rgba(30, 41, 59, 0.65)";
                } else {
                    ctx.fillStyle = isDark ? "rgba(255, 255, 255, 0.07)" : "rgba(255, 255, 255, 0.5)";
                }
                ctx.fillRect(wx, y, 22, 3);
            }
        }

        const texture = new THREE.CanvasTexture(canvas);
        texture.wrapS = THREE.RepeatWrapping;
        texture.wrapT = THREE.RepeatWrapping;
        return texture;
    }, [isDark]);
}

function OrbitalRings({ theme }) {
    const ring1 = useRef();
    const ring2 = useRef();

    useFrame(({ clock }) => {
        const t = clock.getElapsedTime();
        if (ring1.current) ring1.current.rotation.z = t * 0.12;
        if (ring2.current) ring2.current.rotation.z = -t * 0.08;
    });

    if (!theme.isDark) return null;

    return (
        <group rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.2, 0]}>
            <mesh ref={ring1}>
                <ringGeometry args={[36, 36.25, 64]} />
                <meshBasicMaterial color={theme.secondary} transparent opacity={0.45} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
            <mesh ref={ring2}>
                <ringGeometry args={[41, 41.15, 64]} />
                <meshBasicMaterial color={theme.accent} transparent opacity={0.35} side={THREE.DoubleSide} toneMapped={false} />
            </mesh>
        </group>
    );
}

function TrafficStreak({ zPos, speed, color, width = 64 }) {
    const ref = useRef();

    useFrame(({ clock }) => {
        if (!ref.current) return;
        const raw = (clock.getElapsedTime() * speed) % width;
        ref.current.position.x = speed > 0 ? raw - width / 2 : width / 2 - raw;
    });

    return (
        <mesh ref={ref} position={[0, 0.18, zPos]}>
            <boxGeometry args={[2.5, 0.05, 0.08]} />
            <meshBasicMaterial color={color} toneMapped={false} />
        </mesh>
    );
}

function PatrolDrone({ radius, speed, height, color, offset }) {
    const droneRef = useRef();

    useFrame(({ clock }) => {
        const t = clock.getElapsedTime() * speed + offset;
        if (droneRef.current) {
            droneRef.current.position.x = Math.cos(t) * radius;
            droneRef.current.position.z = Math.sin(t) * (radius * 0.35);
            droneRef.current.position.y = height + Math.sin(t * 3) * 0.45;
            droneRef.current.rotation.y = -t;
        }
    });

    return (
        <group ref={droneRef}>
            <mesh>
                <octahedronGeometry args={[0.24, 0]} />
                <meshBasicMaterial color={color} toneMapped={false} />
            </mesh>
            <pointLight color={color} intensity={2.5} distance={8} />
        </group>
    );
}

function RepoMonument({ repo, position, theme }) {
    return (
        <Float speed={2.2} rotationIntensity={0.6} floatIntensity={0.8}>
            <group position={position}>
                <mesh>
                    <octahedronGeometry args={[0.75, 0]} />
                    <meshStandardMaterial
                        color={theme.secondary}
                        emissive={theme.secondary}
                        emissiveIntensity={theme.isDark ? 1.8 : 0.3}
                        wireframe
                        toneMapped={false}
                    />
                </mesh>
                <mesh>
                    <octahedronGeometry args={[0.42, 0]} />
                    <meshBasicMaterial color={theme.accent} toneMapped={false} />
                </mesh>
                <Html position={[0, 1.35, 0]} center distanceFactor={22}>
                    <div className="pointer-events-none whitespace-nowrap rounded-lg bg-slate-950/90 px-2.5 py-1 text-[11px] font-mono text-white border border-slate-700/80 shadow-lg backdrop-blur-md">
                        <span className="text-cyan-400">◈</span> {repo.name}
                    </div>
                </Html>
            </group>
        </Float>
    );
}

const Skyscraper = React.memo(function Skyscraper({
    position,
    height,
    color,
    date,
    count,
    ownerLabel,
    theme,
    facadeTexture,
    phase,
}) {
    const [hovered, setHovered] = useState(false);
    const haloRef = useRef();
    const isMid = height > 2.2;
    const isTall = height > 4.5;
    const isMegaTower = height > 8.0;

    useFrame(({ clock }) => {
        if (haloRef.current) {
            haloRef.current.rotation.z = clock.getElapsedTime() * 1.4 + phase;
        }
    });

    if (count === 0) {
        return (
            <group position={position}>
                <mesh
                    position={[0, 0.04, 0]}
                    onPointerOver={(e) => {
                        e.stopPropagation();
                        setHovered(true);
                    }}
                    onPointerOut={() => setHovered(false)}
                >
                    <boxGeometry args={[0.78, 0.08, 0.78]} />
                    <meshStandardMaterial color={hovered ? "#ffffff" : color} roughness={0.4} metalness={0.8} />
                </mesh>
                {hovered && (
                    <Html position={[0, 0.8, 0]} center distanceFactor={16}>
                        <div className="pointer-events-none whitespace-nowrap rounded-xl bg-slate-950/95 px-3 py-1.5 text-xs text-white shadow-2xl border border-slate-800 backdrop-blur-xl">
                            <div className="text-[10px] font-mono uppercase text-slate-400">@{ownerLabel}</div>
                            <div className="font-semibold text-slate-300">0 commits</div>
                            <div className="text-slate-500 font-mono text-[10px]">{date}</div>
                        </div>
                    </Html>
                )}
            </group>
        );
    }

    return (
        <group position={position}>
            {/* Base Plinth */}
            <mesh position={[0, 0.08, 0]}>
                <boxGeometry args={[0.84, 0.16, 0.84]} />
                <meshStandardMaterial color={theme.isDark ? "#0f172a" : "#94a3b8"} metalness={0.9} roughness={0.2} />
            </mesh>

            {/* Low-Poly Chamfered Tower (smoothness=1 cuts triangle count by 75%) */}
            <RoundedBox
                args={[0.72, height, 0.72]}
                radius={0.05}
                smoothness={1}
                position={[0, height / 2 + 0.12, 0]}
                onPointerOver={(e) => {
                    e.stopPropagation();
                    setHovered(true);
                }}
                onPointerOut={() => setHovered(false)}
            >
                <meshStandardMaterial
                    color={hovered ? "#ffffff" : color}
                    map={facadeTexture}
                    emissive={theme.isDark ? color : "#000000"}
                    emissiveIntensity={theme.isDark ? (hovered ? 1.9 : 0.62) : 0}
                    roughness={0.18}
                    metalness={0.85}
                    toneMapped={false}
                />
            </RoundedBox>

            {/* Fiber-Optic Edge Strip */}
            {theme.isDark && (
                <mesh position={[0, height / 2 + 0.12, 0]} raycast={() => null}>
                    <boxGeometry args={[0.745, height * 0.96, 0.04]} />
                    <meshBasicMaterial color={hovered ? "#ffffff" : color} toneMapped={false} />
                </mesh>
            )}

            {/* Tier-1 Stepped Setback Crown */}
            {isMid && (
                <RoundedBox
                    args={[0.52, 0.42, 0.52]}
                    radius={0.04}
                    smoothness={1}
                    position={[0, height + 0.3, 0]}
                    raycast={() => null}
                >
                    <meshStandardMaterial
                        color={hovered ? "#ffffff" : color}
                        emissive={theme.isDark ? color : "#000000"}
                        emissiveIntensity={theme.isDark ? 0.95 : 0}
                        metalness={0.92}
                        roughness={0.15}
                        toneMapped={false}
                    />
                </RoundedBox>
            )}

            {/* Tier-2 Upper Observation Deck */}
            {isTall && (
                <mesh position={[0, height + 0.65, 0]} raycast={() => null}>
                    <cylinderGeometry args={[0.18, 0.24, 0.35, 6]} />
                    <meshStandardMaterial
                        color={hovered ? "#ffffff" : color}
                        emissive={theme.isDark ? color : "#000000"}
                        emissiveIntensity={1.2}
                        metalness={0.95}
                        roughness={0.1}
                        toneMapped={false}
                    />
                </mesh>
            )}

            {/* Mega-Tower Laser Spire, Rotating Holo-Ring & Sky-Beam */}
            {isMegaTower && (
                <group position={[0, height + 0.85, 0]}>
                    <mesh position={[0, 0.75, 0]} raycast={() => null}>
                        <cylinderGeometry args={[0.012, 0.045, 1.5, 6]} />
                        <meshStandardMaterial color="#e2e8f0" metalness={0.95} roughness={0.08} />
                    </mesh>

                    <mesh position={[0, 1.55, 0]} raycast={() => null}>
                        <octahedronGeometry args={[0.09, 0]} />
                        <meshBasicMaterial color="#ffffff" toneMapped={false} />
                    </mesh>

                    {theme.isDark && (
                        <mesh ref={haloRef} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.55, 0]} raycast={() => null}>
                            <ringGeometry args={[0.36, 0.43, 16]} />
                            <meshBasicMaterial color={color} side={THREE.DoubleSide} toneMapped={false} />
                        </mesh>
                    )}

                    {theme.isDark && (
                        <mesh position={[0, 7.5, 0]} raycast={() => null}>
                            <cylinderGeometry args={[0.02, 0.14, 15, 8, 1, true]} />
                            <meshBasicMaterial
                                color={color}
                                transparent
                                opacity={0.16}
                                side={THREE.DoubleSide}
                                depthWrite={false}
                                toneMapped={false}
                            />
                        </mesh>
                    )}
                </group>
            )}

            {hovered && (
                <Html position={[0, height + (isMegaTower ? 2.7 : 1.4), 0]} center distanceFactor={16}>
                    <div className="pointer-events-none whitespace-nowrap rounded-xl bg-slate-950/95 px-3.5 py-2 text-xs text-white shadow-2xl border border-slate-700/90 backdrop-blur-xl">
                        <div className="text-[10px] font-mono uppercase tracking-wider text-slate-400">
                            @{ownerLabel}
                        </div>
                        <div className="font-bold text-sm" style={{ color }}>
                            {count} {count === 1 ? "commit" : "commits"}
                        </div>
                        <div className="text-slate-400 font-mono text-[11px]">{date}</div>
                    </div>
                </Html>
            )}
        </group>
    );
});

function DroneFlightController() {
    const { camera } = useThree();
    const keys = useRef({});

    useEffect(() => {
        camera.position.set(0, 6, 22);
        camera.lookAt(0, 4, 0);

        const onKeyDown = (e) => (keys.current[e.code] = true);
        const onKeyUp = (e) => (keys.current[e.code] = false);
        window.addEventListener("keydown", onKeyDown);
        window.addEventListener("keyup", onKeyUp);
        return () => {
            window.removeEventListener("keydown", onKeyDown);
            window.removeEventListener("keyup", onKeyUp);
        };
    }, [camera]);

    useFrame((_, delta) => {
        const speed = 18 * delta;
        const rotSpeed = 1.6 * delta;
        if (keys.current["KeyW"] || keys.current["ArrowUp"]) camera.translateZ(-speed);
        if (keys.current["KeyS"] || keys.current["ArrowDown"]) camera.translateZ(speed);
        if (keys.current["KeyA"] || keys.current["ArrowLeft"]) camera.rotation.y += rotSpeed;
        if (keys.current["KeyD"] || keys.current["ArrowRight"]) camera.rotation.y -= rotSpeed;
        if (keys.current["KeyE"] || keys.current["Space"]) camera.position.y += speed * 0.7;
        if (keys.current["KeyQ"] || keys.current["ShiftLeft"])
            camera.position.y = Math.max(1.2, camera.position.y - speed * 0.7);
    });

    return null;
}

function CameraController({ cameraPreset, autoRotate, flightMode }) {
    const controlsRef = useRef();

    useFrame(({ camera }) => {
        if (flightMode || !controlsRef.current) return;
        const targets = {
            overview: new THREE.Vector3(26, 22, 28),
            street: new THREE.Vector3(17, 3.8, 13.5),
            top: new THREE.Vector3(0, 46, 10),
        };
        if (cameraPreset && targets[cameraPreset]) {
            camera.position.lerp(targets[cameraPreset], 0.06);
        }
        controlsRef.current.update();
    });

    if (flightMode) return <DroneFlightController />;

    return (
        <OrbitControls
            ref={controlsRef}
            autoRotate={autoRotate}
            autoRotateSpeed={0.75}
            enableDamping={true}
            dampingFactor={0.08}
            enablePan={true}
            minDistance={7}
            maxDistance={72}
            maxPolarAngle={Math.PI / 2.08}
        />
    );
}

export default function CityScene({
    weeks,
    rivalWeeks = null,
    primaryLogin = "user",
    rivalLogin = "rival",
    topRepos = [],
    themeKey = "cyberpunk",
    autoRotate = false,
    flightMode = false,
    cameraPreset = null,
    canvasRef,
}) {
    const theme = THEMES[themeKey] || THEMES.cyberpunk;
    const facadeTexture = useTechFacadeTexture(theme.isDark);
    const isBattle = Boolean(rivalWeeks);

    const offsetX = (weeks.length * 1.15) / 2;
    const offsetZ = (7 * 1.15) / 2;

    const getColor = (count, palette) => {
        if (count === 0) return palette[0];
        if (count <= 2) return palette[1];
        if (count <= 5) return palette[2];
        if (count <= 10) return palette[3];
        return palette[4];
    };

    return (
        <Canvas
            dpr={[1, 1.5]}
            camera={{ position: [26, 22, 28], fov: 38 }}
            gl={{ preserveDrawingBuffer: true, antialias: false, powerPreference: "high-performance" }}
            onCreated={({ gl }) => {
                if (canvasRef) canvasRef.current = gl.domElement;
            }}
            className="h-full w-full"
        >
            <color attach="background" args={[theme.bg]} />
            <fog attach="fog" args={[theme.bg, 48, 130]} />

            <ambientLight intensity={theme.isDark ? 0.45 : 0.95} />
            <directionalLight position={[24, 38, 22]} intensity={theme.isDark ? 1.1 : 1.6} />
            <pointLight position={[-22, 16, -12]} intensity={1.5} color={theme.accent} />
            <pointLight position={[22, 14, 12]} intensity={1.2} color={theme.secondary} />

            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.12, 0]}>
                <planeGeometry args={[66, isBattle ? 28 : 14]} />
                <MeshReflectorMaterial
                    blur={[0, 0]}
                    resolution={256}
                    mixBlur={0}
                    mixStrength={theme.isDark ? 25 : 8}
                    roughness={0.35}
                    color={theme.ground}
                    metalness={0.7}
                />
            </mesh>

            <Grid
                position={[0, 0.14, 0]}
                args={[65, isBattle ? 27 : 13]}
                cellSize={1.15}
                cellThickness={0.7}
                cellColor={theme.grid}
                sectionSize={5.75}
                sectionThickness={1.4}
                sectionColor={theme.secondary}
                fadeDistance={75}
            />

            <OrbitalRings theme={theme} />

            {theme.isDark && (
                <>
                    <TrafficStreak zPos={-4.6} speed={14} color={theme.secondary} />
                    <TrafficStreak zPos={0} speed={-19} color={theme.accent} />
                    <TrafficStreak zPos={4.6} speed={12} color={theme.secondary} />
                </>
            )}

            {theme.isDark && (
                <Sparkles count={100} scale={[66, 20, 28]} size={2} speed={0.45} color={theme.secondary} />
            )}

            <PatrolDrone radius={29} speed={0.35} height={12} color={theme.accent} offset={0} />
            <PatrolDrone radius={23} speed={-0.45} height={9} color={theme.secondary} offset={2.2} />

            {!isBattle &&
                topRepos.slice(0, 3).map((repo, idx) => (
                    <RepoMonument
                        key={repo.name}
                        repo={repo}
                        position={[(idx - 1) * 18, 15.5, -7.5]}
                        theme={theme}
                    />
                ))}

            <group position={[0, 0.14, isBattle ? -6.5 : 0]}>
                {weeks.map((week, wIdx) =>
                    week.contributionDays.map((day, dIdx) => {
                        const height =
                            day.contributionCount === 0
                                ? 0.08
                                : Math.min(Math.pow(day.contributionCount, 0.78) * 0.95 + 0.5, 13.5);
                        const x = wIdx * 1.15 - offsetX;
                        const z = dIdx * 1.15 - offsetZ;

                        return (
                            <Skyscraper
                                key={`p-${day.date}`}
                                position={[x, 0, z]}
                                height={height}
                                color={getColor(day.contributionCount, theme.palette)}
                                date={day.date}
                                count={day.contributionCount}
                                ownerLabel={primaryLogin}
                                theme={theme}
                                facadeTexture={facadeTexture}
                                phase={wIdx * 0.2 + dIdx * 0.5}
                            />
                        );
                    })
                )}
            </group>

            {isBattle && (
                <group position={[0, 0.14, 6.5]}>
                    {rivalWeeks.map((week, wIdx) =>
                        week.contributionDays.map((day, dIdx) => {
                            const height =
                                day.contributionCount === 0
                                    ? 0.08
                                    : Math.min(Math.pow(day.contributionCount, 0.78) * 0.95 + 0.5, 13.5);
                            const x = wIdx * 1.15 - offsetX;
                            const z = dIdx * 1.15 - offsetZ;

                            return (
                                <Skyscraper
                                    key={`r-${day.date}`}
                                    position={[x, 0, z]}
                                    height={height}
                                    color={getColor(day.contributionCount, theme.rivalPalette)}
                                    date={day.date}
                                    count={day.contributionCount}
                                    ownerLabel={rivalLogin}
                                    theme={theme}
                                    facadeTexture={facadeTexture}
                                    phase={wIdx * 0.2 + dIdx * 0.5}
                                />
                            );
                        })
                    )}
                </group>
            )}

            <CameraController
                cameraPreset={cameraPreset}
                autoRotate={autoRotate}
                flightMode={flightMode}
            />

            {theme.isDark && (
                <EffectComposer disableNormalPass multisampling={0}>
                    <Bloom mipmapBlur luminanceThreshold={0.85} intensity={0.75} />
                    <Vignette eskil={false} offset={0.18} darkness={0.55} />
                </EffectComposer>
            )}
        </Canvas>
    );
}

export { THEMES };
