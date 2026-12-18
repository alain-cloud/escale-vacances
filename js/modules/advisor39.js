import { add, days, overlaps } from './dates.js';
import { summary } from './annual.js';
import { onDuty } from './rhythm.js';
export function normalize(q) {
  const groups = [
    'zero cero',
    'un une one una uno',
    'deux two dos',
    'trois three tres',
    'quatre four cuatro',
    'cinq five cinco',
    'six seis',
    'sept seven siete',
    'huit eight ocho',
    'neuf nine nueve',
    'dix ten diez',
    'onze eleven once',
    'douze twelve doce',
    'treize thirteen trece',
    'quatorze fourteen catorce',
    'quinze fifteen quince',
  ];
  return q
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replace(/\b[a-z]+\b/g, (w) => {
      const i = groups.findIndex((g) => g.split(' ').includes(w));
      return i < 0 ? w : i;
    })
    .replace(/(\d+)\s*(semaines?|weeks?|semanas?)\b/g, (_, n) => 7 * n + ' days')
    .replace(/(\d)\s+(?=\d{3}\b)/g, '$1');
}
export function shift(plan, v, n) {
  const item = { ...v, start: add(v.start, n), end: add(v.end, n) };
  if (v.travel) {
    item.travel = { ...v.travel };
    for (const k of ['stops', 'bookings'])
      item.travel[k] = v.travel[k].map((p) => ({ ...p, when: add(p.when, n) }));
  }
  const adults = plan.family.filter((p) => p.role === 'parent' && v.members.includes(p.id));
  const cost = (x) =>
    [...days(x.start, x.end)].reduce((s, d) => s + adults.filter((p) => onDuty(plan, p, d)).length, 0);
  const gaps = (p) => summary(p).gaps.length;
  return {
    item,
    old: cost(v),
    cost: cost(item),
    before: gaps(plan),
    after: gaps({ ...plan, vacations: plan.vacations.map((p) => (p.id === item.id ? item : p)) }),
    conflicts: [...plan.vacations, ...plan.events, ...plan.exclusions].filter(
      (x) => x.id !== v.id && x.status !== 'rejected' && overlaps(x, item),
    ),
  };
}
// (func (export "cost") (param f64 f64) (result f64) local.get 0 local.get 1 f64.mul)
const product = [
  0, 97, 115, 109, 1, 0, 0, 0, 1, 7, 1, 96, 2, 124, 124, 1, 124, 3, 2, 1, 0, 7, 8, 1, 4, 99, 111, 115, 116, 0,
  0, 10, 9, 1, 7, 0, 32, 0, 32, 1, 162, 11,
];
export async function estimate(rates, units, gpu) {
  let device;
  if (gpu && globalThis.navigator?.gpu)
    try {
      device = await (await navigator.gpu.requestAdapter()).requestDevice();
      const size = rates.length * 4;
      const data = device.createBuffer({
        size,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC | GPUBufferUsage.COPY_DST,
      });
      const read = device.createBuffer({ size, usage: GPUBufferUsage.COPY_DST | GPUBufferUsage.MAP_READ });
      device.queue.writeBuffer(data, 0, new Float32Array(rates));
      const module = device.createShaderModule({
        code: `@group(0) @binding(0) var<storage, read_write> prices: array<f32>;
 @compute @workgroup_size(1) fn main(@builtin(global_invocation_id) id: vec3<u32>){prices[id.x] *= f32(${Number(units)});}`,
      });
      const pipe = await device.createComputePipelineAsync({
        layout: 'auto',
        compute: { module, entryPoint: 'main' },
      });
      const encoder = device.createCommandEncoder(),
        pass = encoder.beginComputePass();
      pass.setPipeline(pipe);
      pass.setBindGroup(
        0,
        device.createBindGroup({
          layout: pipe.getBindGroupLayout(0),
          entries: [{ binding: 0, resource: { buffer: data } }],
        }),
      );
      pass.dispatchWorkgroups(rates.length);
      pass.end();
      encoder.copyBufferToBuffer(data, 0, read, 0, size);
      device.queue.submit([encoder.finish()]);
      await read.mapAsync(GPUMapMode.READ);
      const values = Array.from(new Float32Array(read.getMappedRange()));
      if (values.every((v, i) => v === rates[i] * units)) return values;
    } catch {
    } finally {
      device?.destroy();
    }
  try {
    const { instance } = await WebAssembly.instantiate(new Uint8Array(product));
    return rates.map((n) => instance.exports.cost(n, units));
  } catch {
    return rates.map((n) => n * units);
  }
}
