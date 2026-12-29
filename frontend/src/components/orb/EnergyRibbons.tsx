import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';

interface EnergyRibbonsProps {
  energyRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  audioLevelRef: React.MutableRefObject<number>;
}

const energyRibbonVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uWaveAmp;
  varying vec2 vUv;
  void main() {
    vUv = uv;
    vec3 pos = position + normal * sin(uv.x * 16.0 - uTime * 2.2) * uWaveAmp;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(pos, 1.0);
  }
`;

const energyRibbonFragmentShader = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying vec2 vUv;
  void main() {
    float edge = smoothstep(0.0, 0.25, vUv.y) * smoothstep(1.0, 0.75, vUv.y);
    gl_FragColor = vec4(uColor, edge * uOpacity);
  }
`;

/**
 * Optional luminous orbital energy ribbon overlay used with the 3D orb.
 */
export function EnergyRibbons({ energyRef, speedRef, audioLevelRef }: EnergyRibbonsProps) {
  const groupRef = useRef<THREE.Group>(null);

  const { geometry, material } = useMemo(() => {
    const geo = new THREE.TorusGeometry(1.04, 0.008, 8, 96);
    const mat = new THREE.ShaderMaterial({
      vertexShader: energyRibbonVertexShader,
      fragmentShader: energyRibbonFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uWaveAmp: { value: 0.004 },
        uOpacity: { value: 0.28 },
        uColor: { value: new THREE.Color('#FFC19A') },
      },
    });
    return { geometry: geo, material: mat };
  }, []);

  useEffect(() => {
    return () => {
      geometry.dispose();
      material.dispose();
    };
  }, [geometry, material]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    if (groupRef.current) {
      groupRef.current.rotation.y += dt * speedRef.current * 0.6;
      groupRef.current.rotation.x += dt * speedRef.current * 0.22;
    }
    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uWaveAmp.value = 0.003 + audioLevelRef.current * 0.015;
    material.uniforms.uOpacity.value = 0.12 + energyRef.current * 0.25 + audioLevelRef.current * 0.2;
  });

  return (
    <group ref={groupRef} rotation={[0.45, 0.2, 0.35]}>
      <mesh geometry={geometry} material={material} />
    </group>
  );
}
