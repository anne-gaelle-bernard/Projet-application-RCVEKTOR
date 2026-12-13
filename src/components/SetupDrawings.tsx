// Line drawings for the setup sheet panels (side view, front suspension, top view).
// Drawn for RCVEKTOR in the style of a printed setup sheet: black lines on white.
import Svg, { Circle, G, Line, Path, Polyline, Rect } from 'react-native-svg';

const INK = '#141414';
const GREY = '#9A9A9A';

/** Coil spring between two points, as a zigzag polyline. */
function spring(x1: number, y1: number, x2: number, y2: number, coils = 6, amp = 4) {
  const dx = x2 - x1, dy = y2 - y1;
  const len = Math.hypot(dx, dy);
  const nx = -dy / len, ny = dx / len;
  const pts = [`${x1},${y1}`];
  const steps = coils * 2;
  for (let i = 1; i < steps; i++) {
    const t = i / steps, s = i % 2 ? amp : -amp;
    pts.push(`${x1 + dx * t + nx * s},${y1 + dy * t + ny * s}`);
  }
  pts.push(`${x2},${y2}`);
  return pts.join(' ');
}

/** Shock absorber: body, shaft and spring around it. */
function Shock({ x1, y1, x2, y2, amp = 4 }: { x1: number; y1: number; x2: number; y2: number; amp?: number }) {
  const mx = x1 + (x2 - x1) * 0.55, my = y1 + (y2 - y1) * 0.55;
  return (
    <G>
      <Line x1={x1} y1={y1} x2={mx} y2={my} stroke={INK} strokeWidth={amp * 1.6} strokeLinecap="round" />
      <Line x1={mx} y1={my} x2={x2} y2={y2} stroke={INK} strokeWidth={1.5} />
      <Polyline points={spring(x1, y1, x2, y2, 7, amp + 1.5)} fill="none" stroke={INK} strokeWidth={1} />
      <Circle cx={x1} cy={y1} r={2.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
      <Circle cx={x2} cy={y2} r={2.2} fill="#fff" stroke={INK} strokeWidth={1.2} />
    </G>
  );
}

function Wheel({ cx, cy, r }: { cx: number; cy: number; r: number }) {
  return (
    <G>
      <Circle cx={cx} cy={cy} r={r} fill="#fff" stroke={INK} strokeWidth={2.5} />
      <Circle cx={cx} cy={cy} r={r * 0.58} fill="none" stroke={INK} strokeWidth={1.2} />
      {[0, 60, 120, 180, 240, 300].map((a) => {
        const rad = (a * Math.PI) / 180;
        return <Line key={a} x1={cx + Math.cos(rad) * 3} y1={cy + Math.sin(rad) * 3} x2={cx + Math.cos(rad) * r * 0.58} y2={cy + Math.sin(rad) * r * 0.58} stroke={INK} strokeWidth={0.8} />;
      })}
      <Circle cx={cx} cy={cy} r={3} fill={INK} />
    </G>
  );
}

/** Two-headed dimension arrow (vertical or horizontal). */
function Dim({ x1, y1, x2, y2 }: { x1: number; y1: number; x2: number; y2: number }) {
  const vertical = x1 === x2;
  const head = (x: number, y: number, dir: 1 | -1) =>
    vertical ? `M${x - 2.5},${y + dir * 4} L${x},${y} L${x + 2.5},${y + dir * 4}` : `M${x + dir * 4},${y - 2.5} L${x},${y} L${x + dir * 4},${y + 2.5}`;
  return (
    <G>
      <Line x1={x1} y1={y1} x2={x2} y2={y2} stroke={INK} strokeWidth={0.9} />
      <Path d={`${head(x1, y1, 1)} ${head(x2, y2, -1)}`} fill="none" stroke={INK} strokeWidth={0.9} />
    </G>
  );
}

const box = (aspect: number) => ({ width: '100%' as const, aspectRatio: aspect, marginBottom: 8, backgroundColor: '#fff', borderWidth: 1, borderColor: INK });

/** Side view: chassis, servo, centre shock with its length/preload, pod, rear wing, ride heights. */
export function SideViewDrawing() {
  return (
    <Svg viewBox="0 0 340 120" style={box(340 / 120)}>
      {/* ground */}
      <Line x1={6} y1={110} x2={334} y2={110} stroke={GREY} strokeWidth={1} strokeDasharray="4 3" />
      {/* chassis plate + front bumper */}
      <Path d="M14 84 L40 94 L296 94 L296 99 L40 99 L12 88 Z" fill={INK} />
      {/* front suspension: upright, arms, spring */}
      <Line x1={60} y1={66} x2={64} y2={94} stroke={INK} strokeWidth={3} />
      <Line x1={64} y1={70} x2={96} y2={74} stroke={INK} strokeWidth={1.5} />
      <Polyline points={spring(80, 72, 80, 93, 5, 3)} fill="none" stroke={INK} strokeWidth={1} />
      <Wheel cx={56} cy={88} r={21} />
      {/* servo, servo arm and steering link */}
      <Rect x={104} y={78} width={30} height={16} rx={2} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <Line x1={119} y1={78} x2={121} y2={66} stroke={INK} strokeWidth={2.5} strokeLinecap="round" />
      <Line x1={121} y1={67} x2={66} y2={70} stroke={INK} strokeWidth={1} />
      {/* battery */}
      <Rect x={142} y={84} width={56} height={10} fill="#fff" stroke={INK} strokeWidth={1.2} strokeDasharray="3 2" />
      {/* centre shock with length and preload dimensions */}
      <Line x1={200} y1={94} x2={200} y2={76} stroke={INK} strokeWidth={2} />
      <Shock x1={204} y1={76} x2={252} y2={76} amp={3.5} />
      <Dim x1={204} y1={60} x2={252} y2={60} />
      <Dim x1={204} y1={66} x2={226} y2={66} />
      {/* rear pod: motor, spur gear, side spring */}
      <Circle cx={278} cy={82} r={24} fill="none" stroke={INK} strokeWidth={1} strokeDasharray="2 2" />
      <Wheel cx={278} cy={86} r={23} />
      <Rect x={252} y={66} width={20} height={16} rx={3} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <Polyline points={spring(248, 90, 248, 72, 4, 3)} fill="none" stroke={INK} strokeWidth={1} />
      {/* rear wing, its three mounting holes */}
      <Line x1={292} y1={70} x2={306} y2={34} stroke={INK} strokeWidth={2} />
      <Path d="M296 30 L334 26 L334 34 L298 36 Z" fill="#fff" stroke={INK} strokeWidth={1.5} />
      {[0, 1, 2].map((i) => <Circle key={i} cx={312} cy={44 + i * 7} r={2.2} fill="none" stroke={INK} strokeWidth={1} />)}
      {/* droop and ride height arrows: front, middle, rear */}
      <Dim x1={30} y1={95} x2={30} y2={109} />
      <Dim x1={88} y1={99} x2={88} y2={109} />
      <Dim x1={170} y1={99} x2={170} y2={109} />
      <Dim x1={236} y1={99} x2={236} y2={109} />
      <Dim x1={310} y1={99} x2={310} y2={109} />
    </Svg>
  );
}

/** Front view of the front suspension: arms, upright, coil spring, shims, chassis bulkhead. */
export function FrontSuspensionDrawing() {
  const side = (m: (x: number) => number) => (
    <G>
      {/* tyre */}
      <Rect x={Math.min(m(16), m(48))} y={34} width={32} height={74} rx={8} fill="#fff" stroke={INK} strokeWidth={2.5} />
      {[46, 58, 70, 82, 94].map((y) => <Line key={y} x1={m(18)} y1={y} x2={m(46)} y2={y} stroke={GREY} strokeWidth={0.8} />)}
      {/* upright (kingpin) */}
      <Line x1={m(58)} y1={48} x2={m(62)} y2={98} stroke={INK} strokeWidth={4} strokeLinecap="round" />
      <Line x1={m(48)} y1={72} x2={m(60)} y2={72} stroke={INK} strokeWidth={2} />
      {/* upper arm (camber link) and lower arm */}
      <Line x1={m(60)} y1={54} x2={m(136)} y2={62} stroke={INK} strokeWidth={2} />
      <Path d={`M${m(62)} 94 L${m(136)} 86 L${m(136)} 92 L${m(62)} 98 Z`} fill={INK} />
      {/* coil spring between the arms */}
      <Polyline points={spring(m(98), 60, m(98), 90, 6, 4)} fill="none" stroke={INK} strokeWidth={1.2} />
      {/* shims at the arm pivots */}
      {[0, 1, 2].map((i) => <Rect key={`u${i}`} x={Math.min(m(137 + i * 3), m(139 + i * 3))} y={56} width={2} height={11} fill={INK} />)}
      {[0, 1, 2].map((i) => <Rect key={`l${i}`} x={Math.min(m(137 + i * 3), m(139 + i * 3))} y={82} width={2} height={12} fill={INK} />)}
      {/* shim under the upright (ride height) */}
      <Rect x={Math.min(m(54), m(68))} y={99} width={14} height={2.5} fill={INK} />
    </G>
  );
  return (
    <Svg viewBox="0 0 340 118" style={box(340 / 118)}>
      <Line x1={6} y1={112} x2={334} y2={112} stroke={GREY} strokeWidth={1} strokeDasharray="4 3" />
      {/* chassis plate and bulkhead */}
      <Rect x={130} y={98} width={80} height={5} fill={INK} />
      <Rect x={146} y={56} width={48} height={42} rx={3} fill="#fff" stroke={INK} strokeWidth={1.8} />
      <Circle cx={170} cy={77} r={6} fill="none" stroke={INK} strokeWidth={1.2} />
      {side((x) => x)}
      {side((x) => 340 - x)}
      {/* camber angle guide on the left wheel */}
      <Line x1={32} y1={22} x2={32} y2={112} stroke={GREY} strokeWidth={0.8} strokeDasharray="3 2" />
      <Line x1={28} y1={22} x2={36} y2={112} stroke={INK} strokeWidth={0.8} strokeDasharray="3 2" />
    </Svg>
  );
}

/** Top view: front spoiler, toe, arms, Ackermann plate, servo, battery, pod links, pod, rear wing. */
export function TopViewDrawing() {
  return (
    <Svg viewBox="0 0 340 150" style={box(340 / 150)}>
      {/* front spoiler */}
      <Rect x={6} y={30} width={12} height={90} rx={2} fill="#fff" stroke={INK} strokeWidth={1.8} />
      <Line x1={18} y1={75} x2={34} y2={75} stroke={INK} strokeWidth={2} />
      {/* chassis plate outline */}
      <Path d="M32 66 L112 58 L214 54 L232 54 L232 96 L214 96 L112 92 L32 84 Z" fill="#F1F1EF" stroke={INK} strokeWidth={1.8} />
      {/* front arms + uprights */}
      <Path d="M96 60 L70 32 M110 60 L74 34" stroke={INK} strokeWidth={2} fill="none" />
      <Path d="M96 90 L70 118 M110 90 L74 116" stroke={INK} strokeWidth={2} fill="none" />
      {/* front wheels with a little toe-out, and the toe guide */}
      <Rect x={48} y={10} width={36} height={22} rx={4} fill="#fff" stroke={INK} strokeWidth={2.2} transform="rotate(-5 66 21)" />
      <Rect x={48} y={118} width={36} height={22} rx={4} fill="#fff" stroke={INK} strokeWidth={2.2} transform="rotate(5 66 129)" />
      <Line x1={40} y1={21} x2={92} y2={21} stroke={GREY} strokeWidth={0.8} strokeDasharray="3 2" />
      {/* Ackermann plate with its 3 holes and the steering links */}
      <Path d="M112 68 L128 64 L128 86 L112 82 Z" fill="#fff" stroke={INK} strokeWidth={1.4} />
      {[0, 1, 2].map((i) => <Circle key={i} cx={118 + i * 4} cy={75} r={1.4} fill={INK} />)}
      <Line x1={118} y1={70} x2={74} y2={30} stroke={INK} strokeWidth={1} />
      <Line x1={118} y1={80} x2={74} y2={120} stroke={INK} strokeWidth={1} />
      {/* arm brace */}
      <Line x1={70} y1={36} x2={70} y2={114} stroke={INK} strokeWidth={1} strokeDasharray="4 2" />
      {/* servo */}
      <Rect x={134} y={62} width={24} height={26} rx={2} fill="#fff" stroke={INK} strokeWidth={1.5} />
      <Circle cx={146} cy={70} r={3} fill={INK} />
      {/* battery (inline) */}
      <Rect x={164} y={62} width={46} height={26} fill="#fff" stroke={INK} strokeWidth={1.4} strokeDasharray="3 2" />
      {/* centre shock and the two pod links */}
      <Polyline points={spring(214, 75, 244, 75, 5, 4)} fill="none" stroke={INK} strokeWidth={1.2} />
      <Line x1={214} y1={58} x2={248} y2={46} stroke={INK} strokeWidth={1.6} />
      <Line x1={214} y1={92} x2={248} y2={104} stroke={INK} strokeWidth={1.6} />
      {/* rear pod with motor, axle, spur */}
      <Rect x={244} y={40} width={44} height={70} rx={3} fill="#fff" stroke={INK} strokeWidth={1.8} />
      <Circle cx={266} cy={80} r={12} fill="none" stroke={INK} strokeWidth={1.5} />
      <Line x1={276} y1={8} x2={276} y2={142} stroke={INK} strokeWidth={2.2} />
      <Rect x={270} y={44} width={12} height={24} fill="#fff" stroke={INK} strokeWidth={1.2} />
      {/* rear wheels */}
      <Rect x={256} y={6} width={40} height={28} rx={5} fill="#fff" stroke={INK} strokeWidth={2.5} />
      <Rect x={256} y={116} width={40} height={28} rx={5} fill="#fff" stroke={INK} strokeWidth={2.5} />
      {/* rear wing */}
      <Line x1={288} y1={75} x2={312} y2={75} stroke={INK} strokeWidth={2} />
      <Rect x={312} y={32} width={14} height={86} rx={2} fill="#fff" stroke={INK} strokeWidth={1.8} />
      {/* width shims (front and rear axle) */}
      <Rect x={62} y={33} width={8} height={3} fill={INK} />
      <Rect x={272} y={35} width={8} height={3} fill={INK} />
    </Svg>
  );
}
