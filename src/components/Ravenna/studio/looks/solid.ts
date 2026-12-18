import {
  ACESFilmicToneMapping,
  DirectionalLight,
  HemisphereLight,
  PointLight,
  Scene,
  Vector3,
} from 'three';
import type { LookMaker } from '../stage';
import { FUR_PARTS, WEIGHT } from '../studio';

/** How long her fur takes to grow when she arrives, in seconds. */
const GROWS_IN = 0.8;

const clamp = (value: number): number => Math.max(-1, Math.min(1, value));

/**
 * Ravenna in three dimensions, with her fur. Her head and her eyes follow
 * the pointer; with nothing to follow she looks around, sways her tail and
 * blinks. She arrives bare, and her fur grows on her; a hand going over
 * her combs it its way.
 */
const solid: LookMaker = (stage) => {
  const { studio, pointer } = stage;
  const { renderer, model } = studio;
  const { cat, head, tail, eyes, ears, fur, clock, grown } = model;
  const scene = new Scene();
  // Her fur lags behind what it grows on, and swings back: a spring for
  // each part, pulled by how fast the part turns and by the hand on her.
  const swing = {
    body: { at: new Vector3(), speed: new Vector3(), pull: new Vector3() },
    head: { at: new Vector3(), speed: new Vector3(), pull: new Vector3() },
    tail: { at: new Vector3(), speed: new Vector3(), pull: new Vector3() },
  };
  const stroke = new Vector3();
  const pose = { headX: 0, headY: 0, eyeX: [0, 0], eyeY: [-0.26, 0.26] };
  const before = { headX: 0, headY: 0, catY: -0.14, tailZ: 0 };
  const lids = [1, 1];
  let happyUntil = 0;
  let arrivedAt = -Infinity;

  // Black fur on a black page: a warm light in front, and two coloured ones
  // behind her that draw her outline.
  const key = new DirectionalLight(0xfff1de, 4.4);
  const rim = new DirectionalLight(0xff4d79, 2.8);
  const cool = new DirectionalLight(0x8fa6ee, 1.9);
  const fill = new PointLight(0xffffff, 2.4, 12);

  key.position.set(2.5, 3, 5);
  rim.position.set(-4, 2.5, -3.5);
  cool.position.set(4, 3, -3);
  fill.position.set(-0.5, -0.4, 3.2);
  scene.add(new HemisphereLight(0xe9e9f2, 0x0d0a10, 1.2), key, rim, cool, fill);

  return {
    ready: () => studio.furry(),
    arrive: (now) => {
      arrivedAt = now;
    },
    draw: (now) => {
      const time = now / 1000;
      const box = stage.holder.getBoundingClientRect();
      const seen = pointer.seen;
      // With nobody to follow, she looks around on her own.
      const wantX = seen
        ? clamp(
            (pointer.clientX - (box.left + box.width / 2)) /
              (window.innerWidth / 2),
          )
        : Math.sin(time * 0.6) * 0.45;
      const wantY = seen
        ? clamp(
            (pointer.clientY - (box.top + box.height * 0.3)) /
              (window.innerHeight / 2),
          )
        : Math.sin(time * 0.43) * 0.2;
      // Petted, she keeps her eyes shut a moment longer than a blink.
      const blink = now < happyUntil || time % 4.2 < 0.13 ? 0.06 : 1;
      // An ear flicks now and then, one after the other.
      const flick = Math.max(0, Math.sin(time * 2.3) - 0.94) * 4;

      stage.begin();
      studio.wear(null, true);
      scene.add(cat);

      pose.headY += (wantX * 0.62 - pose.headY) * 0.09;
      pose.headX += (wantY * 0.34 - pose.headX) * 0.09;
      head.rotation.set(pose.headX, pose.headY, -pose.headY * 0.18);
      cat.rotation.y = -0.14 + pose.headY * 0.22;
      // Her eyes get there before her head does.
      eyes.forEach((eye, index) => {
        const rest = (index === 0 ? -1 : 1) * 0.26;

        pose.eyeY[index] += (rest + wantX * 0.3 - pose.eyeY[index]) * 0.16;
        pose.eyeX[index] += (wantY * 0.22 - pose.eyeX[index]) * 0.16;
        lids[index] += (blink - lids[index]) * 0.45;
        eye.rotation.set(pose.eyeX[index], pose.eyeY[index], 0);
        eye.scale.y = lids[index];
      });
      tail.rotation.z = Math.sin(time * 1.7) * 0.12;
      tail.rotation.x = Math.sin(time * 1.1) * 0.08;
      cat.scale.y = 1 + Math.sin(time * 1.4) * 0.008;
      ears[0].rotation.z = 0.4 + flick;
      ears[1].rotation.z =
        -0.4 - Math.max(0, Math.sin(time * 1.9 + 2) - 0.95) * 4;

      // A hand going over her combs her fur its way.
      if (pointer.inside) {
        stroke.x = clamp(stroke.x + pointer.moveX * 0.003);
        stroke.y = clamp(stroke.y - pointer.moveY * 0.003);
      }

      // What pulls the fur of each part: the other way from where the part
      // is going, and the way of the hand that strokes her.
      const headTurn = head.rotation.y - before.headY;
      const headNod = head.rotation.x - before.headX;
      const catTurn = cat.rotation.y - before.catY;
      const tailTurn = tail.rotation.z - before.tailZ;

      swing.head.pull.set(-headTurn * 9, headNod * 9, 0);
      swing.body.pull.set(-(catTurn * 12 + headTurn * 2), 0, 0);
      swing.tail.pull.set(tailTurn * 14, -tailTurn * 10, 0);
      FUR_PARTS.forEach((part) => {
        const { at, speed, pull } = swing[part];

        pull.add(stroke).clampLength(0, 0.3);
        // Soft and heavy: it follows, and settles without bouncing.
        speed.x = (speed.x + (pull.x - at.x) * 0.06) * 0.72;
        speed.y = (speed.y + (pull.y - at.y) * 0.06) * 0.72;
        at.add(speed);
        fur[part].push.set(at.x, WEIGHT + at.y, 0);
      });
      stroke.multiplyScalar(0.86);
      clock.value = time;
      grown.value = Math.min(1, (now - arrivedAt) / 1000 / GROWS_IN);

      before.headX = head.rotation.x;
      before.headY = head.rotation.y;
      before.catY = cat.rotation.y;
      before.tailZ = tail.rotation.z;

      renderer.toneMapping = ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.render(scene, stage.camera);
      stage.show();
    },
    pet: (now) => {
      happyUntil = now + 900;
      // Her fur jumps under the hand.
      FUR_PARTS.forEach((part) => {
        swing[part].speed.y -= 0.03;
      });
    },
    dispose: () => {
      scene.remove(cat);
      [key, rim, cool, fill].forEach((light) => light.dispose());
    },
  };
};

export default solid;
