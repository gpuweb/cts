export const description = `
Regression tests for matrix multiplication with transposed operands.
`;

import { makeTestGroup } from '../../../common/framework/test_group.js';
import { Float16Array } from '../../../external/petamoriken/float16/float16.js';
import { AllFeaturesMaxLimitsGPUTest } from '../../gpu_test.js';

export const g = makeTestGroup(AllFeaturesMaxLimitsGPUTest);

type FloatType = 'f32' | 'f16';
type MatrixDim = 2 | 3 | 4;

function createFloatArray(type: FloatType, length: number): Float32Array | Float16Array {
  return type === 'f16' ? new Float16Array(length) : new Float32Array(length);
}

/**
 * Returns the column stride in scalar elements for a WGSL matrix with `rows` rows.
 * matCx3 columns have vec3 alignment (4 elements), while matCx2 and matCx4 are tightly packed.
 */
function matrixColumnStride(rows: MatrixDim): number {
  return rows === 3 ? 4 : rows;
}

/**
 * Creates column-major host-shareable buffer data for a `mat<cols>x<rows><type>`
 * filled with sequential integer values starting at `startValue`, with 0 in padding elements.
 */
function makeMatrixData(
  type: FloatType,
  cols: MatrixDim,
  rows: MatrixDim,
  startValue: number
): Float32Array | Float16Array {
  const stride = matrixColumnStride(rows);
  const data = createFloatArray(type, cols * stride);
  let value = startValue;
  for (let c = 0; c < cols; c++) {
    for (let r = 0; r < rows; r++) {
      data[c * stride + r] = value++;
    }
  }
  return data;
}

g.test('transpose_operands')
  .desc(
    `Tests matrix-matrix multiplication where zero, one, or both operands are results of
transpose(), covering all combinations of matrix dimensions (square and non-square) for f32 and
f16.`
  )
  .params(u =>
    u
      .combine('type', ['f32', 'f16'] as const)
      .combine('lhs_transpose', [false, true] as const)
      .combine('rhs_transpose', [false, true] as const)
      .combine('lhs_rows', [2, 3, 4] as const)
      .combine('common_dim', [2, 3, 4] as const)
      .combine('rhs_cols', [2, 3, 4] as const)
  )
  .fn(t => {
    const { type, lhs_transpose, rhs_transpose, lhs_rows, common_dim, rhs_cols } = t.params;
    if (type === 'f16') {
      t.skipIfDeviceDoesNotHaveFeature('shader-f16');
    }

    // Effective multiplication:
    //   lhsExpr (common_dim cols, lhs_rows rows) * rhsExpr (rhs_cols cols, common_dim rows)
    //     -> result (rhs_cols cols, lhs_rows rows)
    const lhsStorageCols = lhs_transpose ? lhs_rows : common_dim;
    const lhsStorageRows = lhs_transpose ? common_dim : lhs_rows;
    const rhsStorageCols = rhs_transpose ? common_dim : rhs_cols;
    const rhsStorageRows = rhs_transpose ? rhs_cols : common_dim;

    const enableF16 = type === 'f16' ? 'enable f16;\n' : '';
    const lhsExpr = lhs_transpose ? 'transpose(lhs)' : 'lhs';
    const rhsExpr = rhs_transpose ? 'transpose(rhs)' : 'rhs';

    const wgsl = `
${enableF16}@group(0) @binding(0) var<storage, read> lhs: mat${lhsStorageCols}x${lhsStorageRows}<${type}>;
@group(0) @binding(1) var<storage, read> rhs: mat${rhsStorageCols}x${rhsStorageRows}<${type}>;
@group(0) @binding(2) var<storage, read_write> result: mat${rhs_cols}x${lhs_rows}<${type}>;

@compute @workgroup_size(1)
fn main() {
  result = ${lhsExpr} * ${rhsExpr};
}
`;

    // Use small distinct integers (lhs: 1..16, rhs: 17..32) so every product (<= 512) and
    // partial/final dot-product sum (<= 1774) is exactly representable in both f16 and f32.
    const lhsData = makeMatrixData(type, lhsStorageCols, lhsStorageRows, 1);
    const rhsData = makeMatrixData(type, rhsStorageCols, rhsStorageRows, 17);

    const lhsStride = matrixColumnStride(lhsStorageRows);
    const rhsStride = matrixColumnStride(rhsStorageRows);
    const resultStride = matrixColumnStride(lhs_rows);
    const expected = createFloatArray(type, rhs_cols * resultStride);

    for (let c = 0; c < rhs_cols; c++) {
      for (let r = 0; r < lhs_rows; r++) {
        let sum = 0;
        for (let k = 0; k < common_dim; k++) {
          const lhsVal = lhs_transpose ? lhsData[r * lhsStride + k] : lhsData[k * lhsStride + r];
          const rhsVal = rhs_transpose ? rhsData[k * rhsStride + c] : rhsData[c * rhsStride + k];
          sum += lhsVal * rhsVal;
        }
        expected[c * resultStride + r] = sum;
      }
    }

    const pipeline = t.device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: t.device.createShaderModule({ code: wgsl }),
        entryPoint: 'main',
      },
    });

    const lhsBuffer = t.makeBufferWithContents(lhsData, GPUBufferUsage.STORAGE);
    const rhsBuffer = t.makeBufferWithContents(rhsData, GPUBufferUsage.STORAGE);
    const resultBuffer = t.createBufferTracked({
      size: expected.byteLength,
      usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC,
    });

    const bindGroup = t.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        { binding: 0, resource: { buffer: lhsBuffer } },
        { binding: 1, resource: { buffer: rhsBuffer } },
        { binding: 2, resource: { buffer: resultBuffer } },
      ],
    });

    const encoder = t.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bindGroup);
    pass.dispatchWorkgroups(1);
    pass.end();
    t.queue.submit([encoder.finish()]);

    t.expectGPUBufferValuesEqual(resultBuffer, expected);
  });
