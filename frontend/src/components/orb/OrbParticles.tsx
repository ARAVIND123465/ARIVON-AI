import { useEffect, useMemo, useRef } from 'react';
import { useFrame } from '@react-three/fiber';
import * as THREE from 'three';
import { particleFragmentShader, particleVertexShader } from './orbShaders';

interface OrbParticlesProps {
  opacityRef: React.MutableRefObject<number>;
  speedRef: React.MutableRefObject<number>;
  audioLevelRef: React.MutableRefObject<number>;
}

const PARTICLE_COUNT = 64;

export function OrbParticles({ opacityRef, speedRef, audioLevelRef }: OrbParticlesProps) {
  const pointsRef = useRef<THREE.Points>(null);

  const { geometry, material } = useMemo(() => {
    const positions = new Float32Array(PARTICLE_COUNT * 3);
    const scales = new Float32Array(PARTICLE_COUNT);
    const phases = new Float32Array(PARTICLE_COUNT);

    for (let i = 0; i < PARTICLE_COUNT; i++) {
      // Orbit smoothly outside the glass shell
      const radius = 1.14 + Math.random() * 0.32;
      const theta = Math.random() * Math.PI * 2;
      const phi = Math.acos(2 * Math.random() - 1);

      positions[i * 3] = radius * Math.sin(phi) * Math.cos(theta);
      positions[i * 3 + 1] = radius * Math.cos(phi) * 0.85;
      positions[i * 3 + 2] = radius * Math.sin(phi) * Math.sin(theta);

      scales[i] = 1.2 + Math.random() * 2.4;
      phases[i] = Math.random() * Math.PI * 2;
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geo.setAttribute('aScale', new THREE.BufferAttribute(scales, 1));
    geo.setAttribute('aPhase', new THREE.BufferAttribute(phases, 1));

    const mat = new THREE.ShaderMaterial({
      vertexShader: particleVertexShader,
      fragmentShader: particleFragmentShader,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uPixelRatio: { value: Math.min(window.devicePixelRatio || 1, 1.75) },
        uSizeScale: { value: 1.0 },
        uOpacity: { value: 0.25 },
        uColor: { value: new THREE.Color('#FFAA45') },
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
    if (pointsRef.current) {
      pointsRef.current.rotation.y += dt * speedRef.current;
      pointsRef.current.rotation.x += dt * speedRef.current * 0.24;
    }

    material.uniforms.uTime.value = state.clock.elapsedTime;
    material.uniforms.uOpacity.value = Math.min(1, opacityRef.current + audioLevelRef.current * 0.15);
    material.uniforms.uSizeScale.value = 1.0 + audioLevelRef.current * 0.45;
  });

  return <points ref={pointsRef} geometry={geometry} material={material} />;
}
