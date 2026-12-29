import { useEffect, useMemo, useRef } from 'react';
import { Canvas, useFrame, useLoader } from '@react-three/fiber';
import * as THREE from 'three';
import { OrbParticles } from './OrbParticles';
import {
  glassShellFragmentShader,
  heroOrbFragmentShader,
  texturedOrbVertexShader,
} from './orbShaders';
import {
  ORB_STATE_CONFIG,
  sampleSimulatedAudio,
  useReducedMotionPref,
  useTabVisible,
  type OrbState,
} from './useOrbAnimation';

interface OrbInnerSceneProps {
  orbState: OrbState;
  reducedMotion: boolean;
}

const EARTH_TILT_RAD = (14 * Math.PI) / 180;

function OrbInnerScene({ orbState, reducedMotion }: OrbInnerSceneProps) {
  const floatGroupRef = useRef<THREE.Group>(null);
  const orbTexture = useLoader(THREE.TextureLoader, '/arvion-orb.png');

  useEffect(() => {
    orbTexture.colorSpace = THREE.SRGBColorSpace;
    orbTexture.minFilter = THREE.LinearMipmapLinearFilter;
    orbTexture.magFilter = THREE.LinearFilter;
    orbTexture.needsUpdate = true;
  }, [orbTexture]);

  // Smoothly interpolated live animation refs
  const rotSpeedRef = useRef(ORB_STATE_CONFIG.idle.rotationSpeed);
  const deformRef = useRef(ORB_STATE_CONFIG.idle.deformAmp);
  const intensityRef = useRef(ORB_STATE_CONFIG.idle.intensity);
  const energyRef = useRef(ORB_STATE_CONFIG.idle.energy);
  const particleOpacityRef = useRef(ORB_STATE_CONFIG.idle.particleOpacity);
  const particleSpeedRef = useRef(ORB_STATE_CONFIG.idle.particleSpeed);
  const floatAmpRef = useRef(ORB_STATE_CONFIG.idle.floatAmp);
  const audioLevelRef = useRef(0);
  const rotAngleRef = useRef(0);
  const counterAngleRef = useRef(0);

  // Layer 1: Primary hero orb textured with the exact arvion-orb.png artwork
  const primaryOrbMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: texturedOrbVertexShader,
        fragmentShader: heroOrbFragmentShader,
        transparent: true,
        depthWrite: true,
        uniforms: {
          uTexture: { value: orbTexture },
          uTime: { value: 0 },
          uDeformAmp: { value: ORB_STATE_CONFIG.idle.deformAmp },
          uAudioBass: { value: 0 },
          uAudioMid: { value: 0 },
          uAudioTreble: { value: 0 },
          uIntensity: { value: ORB_STATE_CONFIG.idle.intensity },
          uAudioLevel: { value: 0 },
          uEnergy: { value: ORB_STATE_CONFIG.idle.energy },
          uRotAngle: { value: 0 },
          uOpacity: { value: 1.0 },
          uFlowSign: { value: 1.0 },
          uLayerSeed: { value: 0.0 },
        },
      }),
    [orbTexture]
  );

  // Layer 2: Subtle counter-rotating translucent silk ribbon layer from the same artwork
  const secondaryRibbonMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: texturedOrbVertexShader,
        fragmentShader: heroOrbFragmentShader,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        uniforms: {
          uTexture: { value: orbTexture },
          uTime: { value: 0 },
          uDeformAmp: { value: ORB_STATE_CONFIG.idle.deformAmp * 1.15 },
          uAudioBass: { value: 0 },
          uAudioMid: { value: 0 },
          uAudioTreble: { value: 0 },
          uIntensity: { value: ORB_STATE_CONFIG.idle.intensity },
          uAudioLevel: { value: 0 },
          uEnergy: { value: ORB_STATE_CONFIG.idle.energy },
          uRotAngle: { value: 0 },
          uOpacity: { value: 0.24 },
          uFlowSign: { value: -1.0 },
          uLayerSeed: { value: 2.3 },
        },
      }),
    [orbTexture]
  );

  // Layer 3: Outer glossy refractive glass shell
  const glassShellMaterial = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: texturedOrbVertexShader,
        fragmentShader: glassShellFragmentShader,
        transparent: true,
        depthWrite: false,
        uniforms: {
          uTime: { value: 0 },
          uDeformAmp: { value: ORB_STATE_CONFIG.idle.deformAmp },
          uAudioBass: { value: 0 },
          uAudioMid: { value: 0 },
          uAudioTreble: { value: 0 },
          uIntensity: { value: ORB_STATE_CONFIG.idle.intensity },
          uAudioLevel: { value: 0 },
          uEnergy: { value: ORB_STATE_CONFIG.idle.energy },
          uLayerSeed: { value: 4.1 },
        },
      }),
    []
  );

  useEffect(() => {
    return () => {
      primaryOrbMaterial.dispose();
      secondaryRibbonMaterial.dispose();
      glassShellMaterial.dispose();
    };
  }, [primaryOrbMaterial, secondaryRibbonMaterial, glassShellMaterial]);

  useFrame((state, delta) => {
    const dt = Math.min(delta, 0.05);
    const t = state.clock.elapsedTime;
    const target = ORB_STATE_CONFIG[orbState];
    const lerpRate = Math.min(1, dt * 3.8);

    rotSpeedRef.current = THREE.MathUtils.lerp(rotSpeedRef.current, target.rotationSpeed, lerpRate);
    deformRef.current = THREE.MathUtils.lerp(deformRef.current, target.deformAmp, lerpRate);
    intensityRef.current = THREE.MathUtils.lerp(intensityRef.current, target.intensity, lerpRate);
    energyRef.current = THREE.MathUtils.lerp(energyRef.current, target.energy, lerpRate);
    particleOpacityRef.current = THREE.MathUtils.lerp(
      particleOpacityRef.current,
      target.particleOpacity,
      lerpRate
    );
    particleSpeedRef.current = THREE.MathUtils.lerp(
      particleSpeedRef.current,
      target.particleSpeed,
      lerpRate
    );
    floatAmpRef.current = THREE.MathUtils.lerp(floatAmpRef.current, target.floatAmp, lerpRate);

    const audio = reducedMotion
      ? { level: 0, bass: 0, mid: 0, treble: 0 }
      : sampleSimulatedAudio(orbState, t);
    audioLevelRef.current = THREE.MathUtils.lerp(
      audioLevelRef.current,
      audio.level,
      Math.min(1, dt * 10)
    );

    if (!reducedMotion) {
      rotAngleRef.current += dt * rotSpeedRef.current;
      counterAngleRef.current += dt * rotSpeedRef.current * 0.65;

      if (floatGroupRef.current) {
        floatGroupRef.current.position.y = Math.sin(t * 1.15) * floatAmpRef.current;
        const breathe = 1 + Math.sin(t * 1.35) * 0.018 + audioLevelRef.current * 0.04;
        floatGroupRef.current.scale.setScalar(breathe);
      }
    }

    const syncCommonUniforms = (mat: THREE.ShaderMaterial, deformMul = 1.0) => {
      mat.uniforms.uTime.value = reducedMotion ? 0 : t;
      mat.uniforms.uDeformAmp.value = reducedMotion ? 0 : deformRef.current * deformMul;
      mat.uniforms.uAudioBass.value = audio.bass;
      mat.uniforms.uAudioMid.value = audio.mid;
      mat.uniforms.uAudioTreble.value = audio.treble;
      mat.uniforms.uIntensity.value = intensityRef.current;
      mat.uniforms.uAudioLevel.value = audioLevelRef.current;
      mat.uniforms.uEnergy.value = energyRef.current;
    };

    syncCommonUniforms(primaryOrbMaterial, 1.0);
    primaryOrbMaterial.uniforms.uRotAngle.value = rotAngleRef.current;

    syncCommonUniforms(secondaryRibbonMaterial, 1.15);
    secondaryRibbonMaterial.uniforms.uRotAngle.value = counterAngleRef.current;
    secondaryRibbonMaterial.uniforms.uOpacity.value =
      0.16 + energyRef.current * 0.14 + audioLevelRef.current * 0.12;

    syncCommonUniforms(glassShellMaterial, 1.02);
  });

  return (
    <group ref={floatGroupRef}>
      <group rotation={[0, 0, EARTH_TILT_RAD * 0.25]}>
        {/* Primary hero sphere with exact arvion-orb.png artwork */}
        <mesh material={primaryOrbMaterial}>
          <sphereGeometry args={[1.0, 64, 64]} />
        </mesh>

        {/* Counter-rotating depth layer for flowing internal silk motion */}
        <mesh material={secondaryRibbonMaterial} scale={1.015}>
          <sphereGeometry args={[1.0, 48, 48]} />
        </mesh>

        {/* Glossy outer glass shell with Fresnel rim & studio reflections */}
        <mesh material={glassShellMaterial} scale={1.025}>
          <sphereGeometry args={[1.0, 64, 64]} />
        </mesh>
      </group>

      {/* Orbiting glowing particles */}
      <OrbParticles
        opacityRef={particleOpacityRef}
        speedRef={particleSpeedRef}
        audioLevelRef={audioLevelRef}
      />
    </group>
  );
}

interface OrbSceneProps {
  orbState: OrbState;
}

export function OrbScene({ orbState }: OrbSceneProps) {
  const tabVisible = useTabVisible();
  const reducedMotion = useReducedMotionPref();

  return (
    <Canvas
      camera={{ position: [0, 0, 3.15], fov: 44 }}
      dpr={[1, 1.75]}
      frameloop={tabVisible ? 'always' : 'demand'}
      gl={{
        alpha: true,
        antialias: true,
        powerPreference: 'high-performance',
      }}
      style={{ width: '100%', height: '100%', background: 'transparent' }}
    >
      <OrbInnerScene orbState={orbState} reducedMotion={reducedMotion} />
    </Canvas>
  );
}
