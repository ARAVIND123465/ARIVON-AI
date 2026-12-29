/**
 * Custom GLSL shaders for the Arvion AI 3D Orb.
 * Uses the actual /arvion-orb.png artwork as the hero surface & layered
 * internal silk ribbons, wrapped on true 3D geometry with real-time
 * organic wave deformation, Fresnel glass rim highlights, and audio reactivity.
 *
 * Palette:
 *   Primary Orange : #FF5A00
 *   Bright Orange  : #FF7800
 *   Golden Orange  : #FFAA45
 *   Peach          : #FFC19A
 *   Light Peach    : #FFE2CC
 *   Highlights     : #FFFFFF
 */

const SHARED_NOISE = /* glsl */ `
  float arvionHash(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }

  float arvionNoise(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(
        mix(arvionHash(i + vec3(0, 0, 0)), arvionHash(i + vec3(1, 0, 0)), f.x),
        mix(arvionHash(i + vec3(0, 1, 0)), arvionHash(i + vec3(1, 1, 0)), f.x),
        f.y
      ),
      mix(
        mix(arvionHash(i + vec3(0, 0, 1)), arvionHash(i + vec3(1, 0, 1)), f.x),
        mix(arvionHash(i + vec3(0, 1, 1)), arvionHash(i + vec3(1, 1, 1)), f.x),
        f.y
      ),
      f.z
    );
  }
`;

export const texturedOrbVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uDeformAmp;
  uniform float uAudioBass;
  uniform float uAudioMid;
  uniform float uAudioTreble;
  uniform float uEnergy;
  uniform float uLayerSeed;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vWave;

  ${SHARED_NOISE}

  void main() {
    vUv = uv;
    vec3 pos = position;
    vec3 n = normalize(normal);

    // Organic audio-reactive 3D wave deformation (never mechanical uniform scaling)
    float flow1 = arvionNoise(n * 2.3 + vec3(uTime * 0.42 + uLayerSeed, -uTime * 0.28, uTime * 0.2));
    float flow2 = sin(n.y * 5.2 + uTime * (1.25 + uEnergy * 1.45) + uLayerSeed)
                * cos(n.x * 4.2 - uTime * 0.95);
    float ripple = sin(length(n.xz) * 8.5 - uTime * 2.8) * uAudioTreble;

    float wave = (flow1 - 0.5) * 2.0 * (0.42 + uAudioMid * 1.35)
               + flow2 * (0.14 + uAudioBass * 0.58)
               + ripple * 0.22;

    float displacement = wave * uDeformAmp;
    float speechExpand = uAudioBass * 0.045 * (0.7 + 0.3 * (1.0 - abs(n.y)));
    pos += n * (displacement + speechExpand);

    vec4 mvPosition = modelViewMatrix * vec4(pos, 1.0);
    vViewPos = -mvPosition.xyz;
    vNormal = normalize(normalMatrix * n);
    vLocalPos = n;
    vWave = wave;

    gl_Position = projectionMatrix * mvPosition;
  }
`;

/**
 * Primary hero orb shader — samples the exact arvion-orb.png image in screen/view
 * spherical space with gentle swirling UV flow so the silk artwork always looks
 * crisp, faithful to the original image, and genuinely alive in 3D.
 */
export const heroOrbFragmentShader = /* glsl */ `
  uniform sampler2D uTexture;
  uniform float uTime;
  uniform float uIntensity;
  uniform float uAudioLevel;
  uniform float uEnergy;
  uniform float uRotAngle;
  uniform float uOpacity;
  uniform float uFlowSign;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vWave;

  vec2 rotate2D(vec2 p, float a) {
    float c = cos(a);
    float s = sin(a);
    return vec2(c * p.x - s * p.y, s * p.x + c * p.y);
  }

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);

    // Map front-facing 3D normal cleanly onto the circular orb image
    vec2 sphereUv = N.xy * 0.49;

    // Gentle living swirl + continuous Earth-like visual drift
    float swirl = (1.0 - ndotv) * (0.14 + uEnergy * 0.16) * uFlowSign;
    vec2 rotated = rotate2D(sphereUv, uRotAngle * uFlowSign + swirl);

    // Subtle organic liquid-silk distortion reacting to speech & energy
    rotated.x += sin(rotated.y * 9.0 + uTime * (0.9 + uEnergy * 1.1) * uFlowSign) * (0.008 + uAudioLevel * 0.022);
    rotated.y += cos(rotated.x * 8.0 - uTime * (0.8 + uEnergy * 0.9) * uFlowSign) * (0.008 + uAudioLevel * 0.018);

    vec2 sampleUv = clamp(rotated + 0.5, 0.002, 0.998);
    vec4 tex = texture2D(uTexture, sampleUv);

    // Luminous traveling highlight pulse inside the silk ribbons
    float pulseWave = sin(N.x * 3.8 + N.y * 3.2 - uTime * (1.1 + uEnergy * 1.3)) * 0.5 + 0.5;
    float fresnel = pow(1.0 - ndotv, 2.6);
    float edgeGlow = pow(1.0 - ndotv, 5.0);

    vec3 goldenOrange = vec3(1.0, 0.667, 0.271); // #FFAA45
    vec3 lightPeach   = vec3(1.0, 0.886, 0.8);   // #FFE2CC

    vec3 col = tex.rgb;
    // Slight warmth & luminance lift as the AI thinks / speaks
    col *= 1.0 + uEnergy * 0.16 + uAudioLevel * 0.22 + pulseWave * (0.04 + uEnergy * 0.08);
    col += goldenOrange * fresnel * (0.16 + uIntensity * 0.22);
    col += lightPeach * edgeGlow * (0.22 + uAudioLevel * 0.28);

    // Smooth circular glass alpha so edges look razor-clean on both light & dark modes
    float circleMask = smoothstep(0.0, 0.08, ndotv);
    float alpha = circleMask * uOpacity * clamp(tex.a + fresnel * 0.3, 0.0, 1.0);

    gl_FragColor = vec4(col, alpha);
  }
`;

/**
 * Outer glass shell providing realistic specular reflections & rim refraction
 * over the rotating arvion-orb.png silk layers.
 */
export const glassShellFragmentShader = /* glsl */ `
  uniform float uTime;
  uniform float uIntensity;
  uniform float uAudioLevel;
  uniform float uEnergy;

  varying vec3 vNormal;
  varying vec3 vViewPos;
  varying vec3 vLocalPos;
  varying float vWave;

  void main() {
    vec3 N = normalize(vNormal);
    vec3 V = normalize(vViewPos);
    float ndotv = clamp(dot(N, V), 0.0, 1.0);
    float fresnel = pow(1.0 - ndotv, 3.0);
    float rim = pow(1.0 - ndotv, 5.6);

    vec3 brightOrange = vec3(1.0, 0.471, 0.0);    // #FF7800
    vec3 peach        = vec3(1.0, 0.757, 0.604);  // #FFC19A
    vec3 lightPeach   = vec3(1.0, 0.886, 0.8);    // #FFE2CC

    // Dual glossy glass reflections
    vec3 L1 = normalize(vec3(0.55, 0.78, 0.62));
    float spec1 = pow(max(dot(N, normalize(L1 + V)), 0.0), 48.0);
    vec3 L2 = normalize(vec3(-0.6, -0.52, 0.58));
    float spec2 = pow(max(dot(N, normalize(L2 + V)), 0.0), 26.0) * 0.5;

    float shimmer = smoothstep(-0.2, 0.9, vWave) * (0.1 + uAudioLevel * 0.25);

    vec3 col = mix(brightOrange, peach, fresnel) * fresnel * (0.42 + uIntensity * 0.35);
    col += lightPeach * rim * (0.65 + uEnergy * 0.3);
    col += vec3(1.0) * (spec1 * 0.85 + spec2 * 0.42 + shimmer * 0.16);

    float alpha = clamp(fresnel * 0.52 + rim * 0.35 + spec1 * 0.55 + spec2 * 0.2, 0.0, 0.85);
    gl_FragColor = vec4(col, alpha);
  }
`;

export const particleVertexShader = /* glsl */ `
  uniform float uTime;
  uniform float uPixelRatio;
  uniform float uSizeScale;
  attribute float aScale;
  attribute float aPhase;

  varying float vAlpha;

  void main() {
    vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
    gl_Position = projectionMatrix * mvPosition;
    float twinkle = 0.55 + 0.45 * sin(uTime * 2.8 + aPhase);
    gl_PointSize = max(1.5, aScale * uSizeScale * uPixelRatio * (5.2 / max(1.0, -mvPosition.z)));
    vAlpha = twinkle;
  }
`;

export const particleFragmentShader = /* glsl */ `
  uniform float uOpacity;
  uniform vec3 uColor;
  varying float vAlpha;

  void main() {
    float dist = length(gl_PointCoord - vec2(0.5));
    if (dist > 0.5) discard;
    float glow = pow(1.0 - dist * 2.0, 2.2);
    gl_FragColor = vec4(mix(uColor, vec3(1.0), glow * 0.55), glow * vAlpha * uOpacity);
  }
`;
