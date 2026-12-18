import {
  ACESFilmicToneMapping,
  Object3D,
  Plane,
  Raycaster,
  Scene,
  SpotLight,
  Vector2,
  Vector3,
  MeshStandardMaterial,
  type Material,
  type MeshPhysicalMaterial,
} from 'three';
import type { LookMaker } from '../stage';

/** How wide the beam is where it falls on her, in the units of her model. */
const BEAM = 0.82;
/** How long her eyes take to open in the dark when she arrives, in seconds. */
const OPEN = 0.45;
/** When the torch comes on after she arrives, and how long it takes. */
const LIT_AT = 0.3;
const LIT_IN = 0.45;
/** A slow blink: shut, held, and open again, in seconds. */
const BLINK = { shut: 0.45, held: 0.4, open: 0.65 };
/** Her pupil in the dark and in the light, as shares of the eye's picture. */
const WIDE = new Vector2(0.118, 0.275);
const SLIT = new Vector2(0.03, 0.3);

const clamp = (value: number, low = 0, high = 1): number =>
  Math.max(low, Math.min(high, value));
const smooth = (from: number, to: number, value: number): number => {
  const share = clamp((value - from) / (to - from));

  return share * share * (3 - 2 * share);
};

/**
 * An eye whose pupil can be told how wide to be, and that shines back the
 * light that goes into it, as a cat's does. Everything else is her own eye.
 */
const eyeOf = (own: Material | Material[]) => {
  const eye = ([own].flat()[0] as MeshPhysicalMaterial).clone();
  const pupil = { value: WIDE.clone() };
  const shine = { value: 0 };

  eye.onBeforeCompile = (shader) => {
    shader.uniforms.uPupil = pupil;
    shader.uniforms.uShine = shine;
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform vec2 uPupil;
        uniform float uShine;`,
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // The front of the eye is the left half of its picture.
        vec2 fromPupil = (vMapUv - vec2(0.25, 0.5)) / uPupil;
        float inPupil = 1.0 - smoothstep(0.86, 1.0, length(fromPupil));

        diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.012, 0.006, 0.016), inPupil);`,
      )
      .replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
        totalEmissiveRadiance *= 1.0 - inPupil;
        // What comes back from the bottom of the eye: a pale green gold.
        totalEmissiveRadiance += inPupil * uShine * vec3(0.55, 1.0, 0.3);`,
      );
  };

  return { eye, pupil, shine };
};

/**
 * Ravenna in the dark: a black cat of whom only the eyes show, with the
 * pupils wide. The pointer is a torch, and where its beam falls she is
 * seen as she is, fur and all. Light in her eyes narrows the pupils to a
 * slit, and for a moment they shine back. With no pointer the beam goes
 * over her on its own. A pet gets a slow blink: a cat's way of saying she
 * trusts whoever is there.
 */
const torch: LookMaker = (stage) => {
  const { studio, pointer, pen } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes, ears, clock } = model;
  const scene = new Scene();
  const beam = new SpotLight(0xfff3e2, 0, 0, 0.115, 0.8, 0);
  const aimAt = new Object3D();
  const eyeParts = studio.parts.filter((part) => part.kind === 'eye');
  const glass = new Map(eyeParts.map((part) => [part, eyeOf(part.own)]));
  // Her whiskers and her lids are drawn the same lit or not: here they
  // are given stuff that only shows where the beam falls.
  const whisker = new MeshStandardMaterial({
    color: 0xece7f2,
    roughness: 0.5,
    transparent: true,
    opacity: 0.7,
  });
  const lid = new MeshStandardMaterial({ color: 0x1b181e, roughness: 0.9 });
  const ray = new Raycaster();
  // The beam falls on her front: that is where the pointer is taken to be.
  const front = new Plane(new Vector3(0, 0, 1), -0.45);
  const where = new Vector2();
  const want = new Vector3(0.1, 0.5, 0.45);
  const aim = new Vector3(0.1, 0.5, 0.45);
  const spot = new Vector3();
  const rim = new Vector3();
  const pose = { headX: 0, headY: 0, lids: 0.05, wide: 1 };
  let arrivedAt = 0;
  let pettedAt = -Infinity;
  let last = 0;

  scene.add(beam, aimAt);
  beam.target = aimAt;

  /** Where a spot of the model's space falls on the sheet. */
  const onSheet = (at: Vector3) => {
    spot.copy(at).project(stage.camera);

    return {
      x: (spot.x * 0.5 + 0.5) * stage.width,
      y: (0.5 - spot.y * 0.5) * stage.height,
    };
  };

  return {
    ready: () => studio.furry(),
    arrive: (now) => {
      arrivedAt = now;
      pose.lids = 0.05;
      pose.wide = 1;
      aim.set(0.1, 0.5, 0.45);
    },
    draw: (now) => {
      const time = now / 1000;
      const since = (now - arrivedAt) / 1000;
      const step = Math.min(0.05, Math.max(0.001, (now - last) / 1000));
      const petted = (now - pettedAt) / 1000;
      const power = smooth(LIT_AT, LIT_AT + LIT_IN, since);

      last = now;
      stage.begin();
      studio.wear((part) => {
        if (part.kind === 'shadow') {
          return null;
        }

        if (part.kind === 'whisker') {
          return whisker;
        }

        return part.kind === 'lid' ? lid : glass.get(part)?.eye;
      }, true);
      scene.add(cat);

      // Where the torch points: at the pointer, or going over her by itself.
      if (pointer.inside) {
        where.set(pointer.x, pointer.y);
        ray.setFromCamera(where, stage.camera);
        ray.ray.intersectPlane(front, want);
      } else {
        want.set(
          0.1 + Math.sin(time * 1.25) * 0.7,
          0.15 + Math.sin(time * 0.8 + 0.9) * 0.95,
          0.45,
        );
      }

      // A hand never holds a torch quite still.
      want.x += Math.sin(time * 5.3) * 0.006;
      want.y += Math.cos(time * 4.1) * 0.006;
      aim.lerp(want, 1 - Math.exp(-step * 9));
      aimAt.position.copy(aim);
      beam.position.set(
        stage.camera.position.x + aim.x * 0.3,
        stage.camera.position.y + aim.y * 0.3,
        stage.camera.position.z,
      );
      beam.intensity = 10 * power;

      // She watches the light, her eyes sooner than her head.
      const lookX = clamp((aim.x - 0.02) / 1.4, -1, 1);
      const lookY = clamp((0.55 - aim.y) / 1.6, -1, 1);

      pose.headY += (lookX * 0.4 - pose.headY) * 0.05;
      pose.headX += (lookY * 0.24 - pose.headX) * 0.05;
      head.rotation.set(pose.headX, pose.headY, -pose.headY * 0.16);
      cat.rotation.y = -0.14 + pose.headY * 0.2;
      tail.rotation.z = Math.sin(time * 1.5) * 0.1;
      cat.scale.y = 1 + Math.sin(time * 1.4) * 0.008;
      ears[0].rotation.z = 0.4 + Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;
      clock.value = time;
      cat.updateMatrixWorld(true);

      // How much of the beam is in her eyes: both pupils answer as one.
      let inEyes = 0;

      eyes.forEach((eye) => {
        eye.getWorldPosition(spot);
        inEyes = Math.max(
          inEyes,
          1 -
            smooth(
              BEAM * 0.25,
              BEAM * 0.85,
              Math.hypot(spot.x - aim.x, spot.y - aim.y),
            ),
        );
      });
      inEyes *= power;
      // They close fast on the light, and open again slowly in the dark.
      pose.wide +=
        (1 - inEyes - pose.wide) *
        (1 - Math.exp(-step * (1 - inEyes < pose.wide ? 5 : 1.3)));

      // Her lids: opening when she arrives, a blink now and then, a little
      // shut against the light, and slowly all the way for a pet.
      let lids = smooth(0, OPEN, since) * (time % 5.2 < 0.12 ? 0.08 : 1);

      lids *= 1 - inEyes * 0.22;

      if (petted < BLINK.shut + BLINK.held + BLINK.open) {
        const shut = smooth(0, BLINK.shut, petted);
        const open = smooth(
          BLINK.shut + BLINK.held,
          BLINK.shut + BLINK.held + BLINK.open,
          petted,
        );

        lids *= 1 - (shut - open) * 0.95;
      }

      pose.lids += (Math.max(0.05, lids) - pose.lids) * 0.5;
      eyes.forEach((eye, index) => {
        const rest = (index === 0 ? -1 : 1) * 0.26;

        eye.rotation.set(lookY * 0.04, rest + lookX * 0.1, 0);
        eye.scale.y = pose.lids;
      });
      glass.forEach(({ pupil, shine }) => {
        pupil.value.copy(SLIT).lerp(WIDE, pose.wide);
        // Light comes back out of a pupil still wider than the light
        // calls for: a flash, gone once it has narrowed.
        shine.value = clamp(pose.wide - (1 - inEyes)) * inEyes * 2.2;
      });

      // The light the beam leaves on what is behind her: she stands out
      // against it as the black shape she is.
      const centre = onSheet(aim);
      const edge = onSheet(rim.copy(aim).setX(aim.x + BEAM * 1.25));
      const reach = Math.abs(edge.x - centre.x);
      const glow = pen.createRadialGradient(
        centre.x,
        centre.y,
        0,
        centre.x,
        centre.y,
        reach,
      );

      glow.addColorStop(0, `rgba(255, 240, 216, ${0.13 * power})`);
      glow.addColorStop(0.62, `rgba(255, 240, 216, ${0.085 * power})`);
      glow.addColorStop(1, 'rgba(255, 240, 216, 0)');
      pen.fillStyle = glow;
      pen.fillRect(0, 0, stage.width, stage.height);

      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.render(scene, stage.camera);
      stage.show();

      // Her eyes shining back spill a little past their edge.
      const flash = clamp(pose.wide - (1 - inEyes)) * inEyes * 2;

      if (flash > 0.02) {
        pen.globalCompositeOperation = 'lighter';
        eyes.forEach((eye) => {
          const at = onSheet(eye.getWorldPosition(rim));
          const size = reach * 0.34;
          const halo = pen.createRadialGradient(
            at.x,
            at.y,
            0,
            at.x,
            at.y,
            size,
          );

          halo.addColorStop(
            0,
            `rgba(170, 255, 110, ${0.45 * Math.min(1, flash) * pose.lids})`,
          );
          halo.addColorStop(1, 'rgba(196, 255, 130, 0)');
          pen.fillStyle = halo;
          pen.fillRect(at.x - size, at.y - size, size * 2, size * 2);
        });
        pen.globalCompositeOperation = 'source-over';
      }
    },
    pet: (now) => {
      pettedAt = now;
    },
    dispose: () => {
      scene.remove(cat);
      glass.forEach(({ eye }) => eye.dispose());
      whisker.dispose();
      lid.dispose();
      beam.dispose();
    },
  };
};

export default torch;
