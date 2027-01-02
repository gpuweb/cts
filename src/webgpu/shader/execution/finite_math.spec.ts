export const description = `Test finite math assumption violations`;

import { makeTestGroup } from '../../../common/framework/test_group.js';
import { keysOf } from '../../../common/util/data_tables.js';
import { iterRange } from '../../../common/util/util.js';
import { AllFeaturesMaxLimitsGPUTest } from '../../gpu_test.js';
import { float32BitsToNumber, float16BitsToFloat32 } from '../../util/conversion.js';

export const g = makeTestGroup(AllFeaturesMaxLimitsGPUTest);

// Largest positive f32 value.
const kLargeF32 = float32BitsToNumber(0x7f7fffff);
// Largest positive f16 value.
const kLargeF16 = float16BitsToFloat32(0x7bff);

/**
 * Returns helper values for shaders
 * @param type The test base data type
 * @return shader helper values
 */
function localValues(type: 'f16' | 'f32'): string {
  return `
  let zero = TYPE(ubo.x & 0u);
  let x = TYPE(ubo.x);
  let inf : TYPE = 1.0 / zero;
  let nan : TYPE = zero / zero;
  let large_val : TYPE = ${type === 'f32' ? kLargeF32 : kLargeF16};
`;
}

const kExpressions = {
  // Unary arithmetic
  neg_scalar_inf_in: `-inf`,
  neg_scalar_nan_in: `-nan`,
  neg_vec2_inf_in: `(-vec2(inf, x)).x`,
  neg_vec2_nan_in: `(-vec2(nan, x)).x`,

  // Binary arithmetic: addition
  add_scalar_inf_in: `inf + x`,
  add_scalar_inf_out: `large_val + large_val`,
  add_scalar_nan_in: `nan + x`,
  add_scalar_nan_out: `inf + (-inf)`,
  add_vec2_inf_in: `(vec2(inf, x) + vec2(x, x)).x`,
  add_vec2_inf_out: `(vec2(large_val, x) + vec2(large_val, x)).x`,
  add_vec2_nan_in: `(vec2(nan, x) + vec2(x, x)).x`,
  add_vec2_nan_out: `(vec2(inf, x) + vec2(-inf, x)).x`,
  add_vec2_scalar_inf_in: `(vec2(inf, x) + x).x`,
  add_vec2_scalar_inf_out: `(vec2(large_val, x) + large_val).x`,
  add_vec2_scalar_nan_in: `(vec2(nan, x) + x).x`,
  add_vec2_scalar_nan_out: `(vec2(inf, x) + (-inf)).x`,
  add_scalar_vec2_inf_in: `(inf + vec2(x, x)).x`,
  add_scalar_vec2_inf_out: `(large_val + vec2(large_val, x)).x`,
  add_scalar_vec2_nan_in: `(nan + vec2(x, x)).x`,
  add_scalar_vec2_nan_out: `(inf + vec2(-inf, x)).x`,
  add_mat3_inf_in: `(mat3x3(inf, x, x, x, x, x, x, x, x) + mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  add_mat3_inf_out: `(mat3x3(large_val, x, x, x, x, x, x, x, x) + mat3x3(large_val, x, x, x, x, x, x, x, x))[0].x`,
  add_mat3_nan_in: `(mat3x3(nan, x, x, x, x, x, x, x, x) + mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  add_mat3_nan_out: `(mat3x3(inf, x, x, x, x, x, x, x, x) + mat3x3(-inf, x, x, x, x, x, x, x, x))[0].x`,

  // Binary arithmetic: subtraction
  sub_scalar_inf_in: `inf - x`,
  sub_scalar_inf_out: `large_val - (-large_val)`,
  sub_scalar_nan_in: `nan - x`,
  sub_scalar_nan_out: `inf - inf`,
  sub_vec2_inf_in: `(vec2(inf, x) - vec2(x, x)).x`,
  sub_vec2_inf_out: `(vec2(large_val, x) - vec2(-large_val, x)).x`,
  sub_vec2_nan_in: `(vec2(nan, x) - vec2(x, x)).x`,
  sub_vec2_nan_out: `(vec2(inf, x) - vec2(inf, x)).x`,
  sub_vec2_scalar_inf_in: `(vec2(inf, x) - x).x`,
  sub_vec2_scalar_inf_out: `(vec2(large_val, x) - (-large_val)).x`,
  sub_vec2_scalar_nan_in: `(vec2(nan, x) - x).x`,
  sub_vec2_scalar_nan_out: `(vec2(inf, x) - inf).x`,
  sub_scalar_vec2_inf_in: `(inf - vec2(x, x)).x`,
  sub_scalar_vec2_inf_out: `(large_val - vec2(-large_val, x)).x`,
  sub_scalar_vec2_nan_in: `(nan - vec2(x, x)).x`,
  sub_scalar_vec2_nan_out: `(inf - vec2(inf, x)).x`,
  sub_mat3_inf_in: `(mat3x3(inf, x, x, x, x, x, x, x, x) - mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  sub_mat3_inf_out: `(mat3x3(large_val, x, x, x, x, x, x, x, x) - mat3x3(-large_val, x, x, x, x, x, x, x, x))[0].x`,
  sub_mat3_nan_in: `(mat3x3(nan, x, x, x, x, x, x, x, x) - mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  sub_mat3_nan_out: `(mat3x3(inf, x, x, x, x, x, x, x, x) - mat3x3(inf, x, x, x, x, x, x, x, x))[0].x`,

  // Binary arithmetic: multiplication
  mul_scalar_inf_in: `inf * x`,
  mul_scalar_inf_out: `large_val * x`,
  mul_scalar_nan_in: `nan * x`,
  mul_scalar_nan_out: `inf * zero`,
  mul_vec2_inf_in: `(vec2(inf, x) * vec2(x, x)).x`,
  mul_vec2_inf_out: `(vec2(large_val, x) * vec2(x, x)).x`,
  mul_vec2_nan_in: `(vec2(nan, x) * vec2(x, x)).x`,
  mul_vec2_nan_out: `(vec2(inf, x) * vec2(zero, x)).x`,
  mul_vec2_scalar_inf_in: `(vec2(inf, x) * x).x`,
  mul_vec2_scalar_inf_out: `(vec2(large_val, x) * x).x`,
  mul_vec2_scalar_nan_in: `(vec2(nan, x) * x).x`,
  mul_vec2_scalar_nan_out: `(vec2(inf, x) * zero).x`,
  mul_scalar_vec2_inf_in: `(inf * vec2(x, x)).x`,
  mul_scalar_vec2_inf_out: `(large_val * vec2(x, x)).x`,
  mul_scalar_vec2_nan_in: `(nan * vec2(x, x)).x`,
  mul_scalar_vec2_nan_out: `(inf * vec2(zero, x)).x`,
  mul_mat3_scalar_inf_in: `(mat3x3(inf, x, x, x, x, x, x, x, x) * x)[0].x`,
  mul_mat3_scalar_inf_out: `(mat3x3(large_val, x, x, x, x, x, x, x, x) * x)[0].x`,
  mul_mat3_scalar_nan_in: `(mat3x3(nan, x, x, x, x, x, x, x, x) * x)[0].x`,
  mul_mat3_scalar_nan_out: `(mat3x3(inf, x, x, x, x, x, x, x, x) * zero)[0].x`,
  mul_scalar_mat3_inf_in: `(inf * mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  mul_scalar_mat3_inf_out: `(large_val * mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  mul_scalar_mat3_nan_in: `(nan * mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  mul_scalar_mat3_nan_out: `(inf * mat3x3(zero, x, x, x, x, x, x, x, x))[0].x`,
  mul_mat3_vec3_inf_in: `(mat3x3(inf, x, x, x, x, x, x, x, x) * vec3(x, x, x)).x`,
  mul_mat3_vec3_inf_out: `(mat3x3(large_val, x, x, x, x, x, x, x, x) * vec3(x, x, x)).x`,
  mul_mat3_vec3_nan_in: `(mat3x3(nan, x, x, x, x, x, x, x, x) * vec3(x, x, x)).x`,
  mul_mat3_vec3_nan_out: `(mat3x3(large_val, x, x, large_val, x, x, x, x, x) * vec3(x, -x, x)).x`,
  mul_vec3_mat3_inf_in: `(vec3(inf, x, x) * mat3x3(x, x, x, x, x, x, x, x, x)).x`,
  mul_vec3_mat3_inf_out: `(vec3(large_val, x, x) * mat3x3(x, x, x, x, x, x, x, x, x)).x`,
  mul_vec3_mat3_nan_in: `(vec3(nan, x, x) * mat3x3(x, x, x, x, x, x, x, x, x)).x`,
  mul_vec3_mat3_nan_out: `(vec3(large_val, large_val, x) * mat3x3(x, -x, x, x, x, x, x, x, x)).x`,
  mul_mat3_inf_in: `(mat3x3(inf, x, x, x, x, x, x, x, x) * mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  mul_mat3_inf_out: `(mat3x3(large_val, x, x, x, x, x, x, x, x) * mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  mul_mat3_nan_in: `(mat3x3(nan, x, x, x, x, x, x, x, x) * mat3x3(x, x, x, x, x, x, x, x, x))[0].x`,
  mul_mat3_nan_out: `(mat3x3(large_val, x, x, large_val, x, x, x, x, x) * mat3x3(x, -x, x, x, x, x, x, x, x))[0].x`,

  // Binary arithmetic: division
  div_scalar_inf_in: `inf / x`,
  div_scalar_inf_out: `large_val / 0.5`,
  div_scalar_div_zero: `x / zero`,
  div_scalar_nan_in: `nan / x`,
  div_scalar_nan_out: `inf / inf`,
  div_scalar_zero_div_zero: `zero / zero`,
  div_vec2_inf_in: `(vec2(inf, x) / vec2(x, x)).x`,
  div_vec2_inf_out: `(vec2(large_val, x) / vec2(0.5, x)).x`,
  div_vec2_div_zero: `(vec2(x, x) / vec2(zero, x)).x`,
  div_vec2_nan_in: `(vec2(nan, x) / vec2(x, x)).x`,
  div_vec2_nan_out: `(vec2(inf, x) / vec2(inf, x)).x`,
  div_vec2_zero_div_zero: `(vec2(zero, x) / vec2(zero, x)).x`,
  div_vec2_scalar_inf_in: `(vec2(inf, x) / x).x`,
  div_vec2_scalar_inf_out: `(vec2(large_val, x) / 0.5).x`,
  div_vec2_scalar_div_zero: `(vec2(x, x) / zero).x`,
  div_vec2_scalar_nan_in: `(vec2(nan, x) / x).x`,
  div_vec2_scalar_nan_out: `(vec2(inf, x) / inf).x`,
  div_vec2_scalar_zero_div_zero: `(vec2(zero, x) / zero).x`,
  div_scalar_vec2_inf_in: `(inf / vec2(x, x)).x`,
  div_scalar_vec2_inf_out: `(large_val / vec2(0.5, x)).x`,
  div_scalar_vec2_div_zero: `(x / vec2(zero, x)).x`,
  div_scalar_vec2_nan_in: `(nan / vec2(x, x)).x`,
  div_scalar_vec2_nan_out: `(inf / vec2(inf, x)).x`,
  div_scalar_vec2_zero_div_zero: `(zero / vec2(zero, x)).x`,

  // Binary arithmetic: remainder
  rem_scalar_inf_in: `x % inf`,
  rem_scalar_nan_in: `nan % x`,
  rem_scalar_nan_out: `inf % x`,
  rem_scalar_rem_zero: `x % zero`,
  rem_vec2_inf_in: `(vec2(x, x) % vec2(inf, x)).x`,
  rem_vec2_nan_in: `(vec2(nan, x) % vec2(x, x)).x`,
  rem_vec2_nan_out: `(vec2(inf, x) % vec2(x, x)).x`,
  rem_vec2_rem_zero: `(vec2(x, x) % vec2(zero, x)).x`,
  rem_vec2_scalar_inf_in: `(vec2(x, x) % inf).x`,
  rem_vec2_scalar_nan_in: `(vec2(nan, x) % x).x`,
  rem_vec2_scalar_nan_out: `(vec2(inf, x) % x).x`,
  rem_vec2_scalar_rem_zero: `(vec2(x, x) % zero).x`,
  rem_scalar_vec2_inf_in: `(x % vec2(inf, x)).x`,
  rem_scalar_vec2_nan_in: `(nan % vec2(x, x)).x`,
  rem_scalar_vec2_nan_out: `(inf % vec2(x, x)).x`,
  rem_scalar_vec2_rem_zero: `(x % vec2(zero, x)).x`,

  // Built-in functions
  abs_scalar_inf_in: `abs(-inf)`,
  abs_scalar_nan_in: `abs(nan)`,
  abs_vec2_inf_in: `abs(vec2(-inf, x)).x`,
  abs_vec2_nan_in: `abs(vec2(nan, x)).x`,

  acos_scalar_inf_in: `acos(inf)`,
  acos_scalar_nan_in: `acos(nan)`,
  acos_scalar_nan_out: `acos(2.0 + zero)`,
  acos_vec2_inf_in: `acos(vec2(inf, 0.0)).x`,
  acos_vec2_nan_in: `acos(vec2(nan, 0.0)).x`,
  acos_vec2_nan_out: `acos(vec2(2.0 + zero, 0.0)).x`,

  acosh_scalar_inf_in: `acosh(inf)`,
  acosh_scalar_nan_in: `acosh(nan)`,
  acosh_scalar_nan_out: `acosh(0.5 + zero)`,
  acosh_vec2_inf_in: `acosh(vec2(inf, x)).x`,
  acosh_vec2_nan_in: `acosh(vec2(nan, x)).x`,
  acosh_vec2_nan_out: `acosh(vec2(0.5 + zero, x)).x`,

  asin_scalar_inf_in: `asin(inf)`,
  asin_scalar_nan_in: `asin(nan)`,
  asin_scalar_nan_out: `asin(2.0 + zero)`,
  asin_vec2_inf_in: `asin(vec2(inf, 0.0)).x`,
  asin_vec2_nan_in: `asin(vec2(nan, 0.0)).x`,
  asin_vec2_nan_out: `asin(vec2(2.0 + zero, 0.0)).x`,

  asinh_scalar_inf_in: `asinh(inf)`,
  asinh_scalar_nan_in: `asinh(nan)`,
  asinh_vec2_inf_in: `asinh(vec2(inf, x)).x`,
  asinh_vec2_nan_in: `asinh(vec2(nan, x)).x`,

  atan_scalar_inf_in: `atan(inf)`,
  atan_scalar_nan_in: `atan(nan)`,
  atan_vec2_inf_in: `atan(vec2(inf, x)).x`,
  atan_vec2_nan_in: `atan(vec2(nan, x)).x`,

  atan2_scalar_inf_in: `atan2(inf, x)`,
  atan2_scalar_nan_in: `atan2(nan, x)`,
  atan2_scalar_zero_zero: `atan2(zero, zero)`,
  atan2_vec2_inf_in: `atan2(vec2(inf, x), vec2(x, x)).x`,
  atan2_vec2_nan_in: `atan2(vec2(nan, x), vec2(x, x)).x`,
  atan2_vec2_zero_zero: `atan2(vec2(zero, x), vec2(zero, x)).x`,

  atanh_scalar_inf_in: `atanh(inf)`,
  atanh_scalar_inf_out: `atanh(1.0 + zero)`,
  atanh_scalar_nan_in: `atanh(nan)`,
  atanh_scalar_nan_out: `atanh(2.0 + zero)`,
  atanh_vec2_inf_in: `atanh(vec2(inf, 0.0)).x`,
  atanh_vec2_inf_out: `atanh(vec2(1.0 + zero, 0.0)).x`,
  atanh_vec2_nan_in: `atanh(vec2(nan, 0.0)).x`,
  atanh_vec2_nan_out: `atanh(vec2(2.0 + zero, 0.0)).x`,

  ceil_scalar_inf_in: `ceil(inf)`,
  ceil_scalar_nan_in: `ceil(nan)`,
  ceil_vec2_inf_in: `ceil(vec2(inf, x)).x`,
  ceil_vec2_nan_in: `ceil(vec2(nan, x)).x`,

  clamp_scalar_inf_in: `clamp(inf, 0.0, x)`,
  clamp_scalar_nan_in: `clamp(nan, 0.0, x)`,
  clamp_scalar_low_gt_high: `clamp(x, 10.0 + zero, 0.0)`,
  clamp_vec2_inf_in: `clamp(vec2(inf, x), vec2(0.0, 0.0), vec2(x, x)).x`,
  clamp_vec2_nan_in: `clamp(vec2(nan, x), vec2(0.0, 0.0), vec2(x, x)).x`,
  clamp_vec2_low_gt_high: `clamp(vec2(x, x), vec2(10.0 + zero, 0.0), vec2(0.0, x)).x`,

  cos_scalar_inf_in: `cos(inf)`,
  cos_scalar_nan_in: `cos(nan)`,
  cos_vec2_inf_in: `cos(vec2(inf, x)).x`,
  cos_vec2_nan_in: `cos(vec2(nan, x)).x`,

  cosh_scalar_inf_in: `cosh(inf)`,
  cosh_scalar_inf_out: `cosh(100.0 + zero)`,
  cosh_scalar_nan_in: `cosh(nan)`,
  cosh_vec2_inf_in: `cosh(vec2(inf, x)).x`,
  cosh_vec2_inf_out: `cosh(vec2(100.0 + zero, x)).x`,
  cosh_vec2_nan_in: `cosh(vec2(nan, x)).x`,

  cross_vec3_inf_in: `cross(vec3(x, inf, x), vec3(x, x, x)).x`,
  cross_vec3_inf_out: `cross(vec3(large_val, 1.0, 1.0), vec3(1.0, x, 1.0)).z`,
  cross_vec3_nan_in: `cross(vec3(x, nan, x), vec3(x, x, x)).x`,
  cross_vec3_nan_out: `cross(vec3(large_val, large_val, 1.0), vec3(x, x, 1.0)).z`,

  degrees_scalar_inf_in: `degrees(inf)`,
  degrees_scalar_inf_out: `degrees(large_val)`,
  degrees_scalar_nan_in: `degrees(nan)`,
  degrees_vec2_inf_in: `degrees(vec2(inf, x)).x`,
  degrees_vec2_inf_out: `degrees(vec2(large_val, x)).x`,
  degrees_vec2_nan_in: `degrees(vec2(nan, x)).x`,

  determinant_mat2_inf_in: `determinant(mat2x2(inf, x, x, x))`,
  determinant_mat2_inf_out: `determinant(mat2x2(large_val, 1.0, 1.0, x))`,
  determinant_mat2_nan_in: `determinant(mat2x2(nan, x, x, x))`,
  determinant_mat2_nan_out: `determinant(mat2x2(large_val, large_val, x, x))`,
  determinant_mat3_inf_in: `determinant(mat3x3(inf, 0.0, 0.0, 0.0, x, 0.0, 0.0, 0.0, 1.0))`,
  determinant_mat3_inf_out: `determinant(mat3x3(large_val, 0.0, 0.0, 0.0, x, 0.0, 0.0, 0.0, 1.0))`,
  determinant_mat3_nan_in: `determinant(mat3x3(nan, x, x, x, x, x, x, x, x))`,
  determinant_mat3_nan_out: `determinant(mat3x3(large_val, large_val, 0.0, x, x, 0.0, 0.0, 0.0, 1.0))`,
  determinant_mat4_inf_in: `determinant(mat4x4(inf, 0.0, 0.0, 0.0, 0.0, x, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0))`,
  determinant_mat4_inf_out: `determinant(mat4x4(large_val, 0.0, 0.0, 0.0, 0.0, x, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0))`,
  determinant_mat4_nan_in: `determinant(mat4x4(nan, x, x, x, x, x, x, x, x, x, x, x, x, x, x, x))`,
  determinant_mat4_nan_out: `determinant(mat4x4(large_val, large_val, 0.0, 0.0, x, x, 0.0, 0.0, 0.0, 0.0, 1.0, 0.0, 0.0, 0.0, 0.0, 1.0))`,

  distance_scalar_inf_in: `distance(inf, x)`,
  distance_scalar_inf_out: `distance(large_val, -large_val)`,
  distance_scalar_nan_in: `distance(nan, x)`,
  distance_scalar_nan_out: `distance(inf, inf)`,
  distance_vec2_inf_in: `distance(vec2(inf, x), vec2(x, x))`,
  distance_vec2_inf_out: `distance(vec2(large_val, 0.0), vec2(-large_val, 0.0))`,
  distance_vec2_nan_in: `distance(vec2(nan, x), vec2(x, x))`,
  distance_vec2_nan_out: `distance(vec2(inf, x), vec2(inf, x))`,

  dot_vec2_inf_in: `dot(vec2(inf, x), vec2(x, x))`,
  dot_vec2_inf_out: `dot(vec2(large_val, x), vec2(x, x))`,
  dot_vec2_nan_in: `dot(vec2(nan, x), vec2(x, x))`,
  dot_vec2_nan_out: `dot(vec2(large_val, large_val), vec2(x, -x))`,

  exp_scalar_inf_in: `exp(inf)`,
  exp_scalar_inf_out: `exp(1000.0 + zero)`,
  exp_scalar_nan_in: `exp(nan)`,
  exp_vec2_inf_in: `exp(vec2(inf, x)).x`,
  exp_vec2_inf_out: `exp(vec2(1000.0 + zero, x)).x`,
  exp_vec2_nan_in: `exp(vec2(nan, x)).x`,

  exp2_scalar_inf_in: `exp2(inf)`,
  exp2_scalar_inf_out: `exp2(1000.0 + zero)`,
  exp2_scalar_nan_in: `exp2(nan)`,
  exp2_vec2_inf_in: `exp2(vec2(inf, x)).x`,
  exp2_vec2_inf_out: `exp2(vec2(1000.0 + zero, x)).x`,
  exp2_vec2_nan_in: `exp2(vec2(nan, x)).x`,

  faceForward_vec2_inf_in: `faceForward(vec2(inf, x), vec2(x, x), vec2(x, x)).x`,
  // Intermediate dot(e2, e3) overflows to inf / produces nan.
  faceForward_vec2_inf_out: `faceForward(vec2(large_val, 0.0), vec2(large_val, 0.0), vec2(x, 0.0)).x`,
  faceForward_vec2_nan_in: `faceForward(vec2(nan, x), vec2(x, x), vec2(x, x)).x`,
  faceForward_vec2_nan_out: `faceForward(vec2(x, 0.0), vec2(large_val, large_val), vec2(x, -x)).x`,

  floor_scalar_inf_in: `floor(inf)`,
  floor_scalar_nan_in: `floor(nan)`,
  floor_vec2_inf_in: `floor(vec2(inf, x)).x`,
  floor_vec2_nan_in: `floor(vec2(nan, x)).x`,

  fma_scalar_inf_in: `fma(inf, x, x)`,
  fma_scalar_inf_out: `fma(large_val, 2.0, 1.0)`,
  fma_scalar_nan_in: `fma(nan, x, x)`,
  fma_scalar_nan_out: `fma(inf, zero, x)`,
  fma_vec2_inf_in: `fma(vec2(inf, x), vec2(x, x), vec2(x, x)).x`,
  fma_vec2_inf_out: `fma(vec2(large_val, x), vec2(2.0, x), vec2(1.0, x)).x`,
  fma_vec2_nan_in: `fma(vec2(nan, x), vec2(x, x), vec2(x, x)).x`,
  fma_vec2_nan_out: `fma(vec2(inf, x), vec2(zero, x), vec2(x, x)).x`,

  fract_scalar_inf_in: `fract(inf)`,
  fract_scalar_nan_in: `fract(nan)`,
  fract_vec2_inf_in: `fract(vec2(inf, x)).x`,
  fract_vec2_nan_in: `fract(vec2(nan, x)).x`,

  frexp_scalar_inf_in: `frexp(inf).fract`,
  frexp_scalar_nan_in: `frexp(nan).fract`,
  frexp_vec2_inf_in: `frexp(vec2(inf, x)).fract.x`,
  frexp_vec2_nan_in: `frexp(vec2(nan, x)).fract.x`,

  inverseSqrt_scalar_inf_in: `inverseSqrt(inf)`,
  inverseSqrt_scalar_inf_out: `inverseSqrt(zero)`,
  inverseSqrt_scalar_nan_in: `inverseSqrt(nan)`,
  inverseSqrt_scalar_nan_out: `inverseSqrt(-1.0 + zero)`,
  inverseSqrt_vec2_inf_in: `inverseSqrt(vec2(inf, x)).x`,
  inverseSqrt_vec2_inf_out: `inverseSqrt(vec2(zero, x)).x`,
  inverseSqrt_vec2_nan_in: `inverseSqrt(vec2(nan, x)).x`,
  inverseSqrt_vec2_nan_out: `inverseSqrt(vec2(-1.0 + zero, x)).x`,

  ldexp_scalar_inf_in: `ldexp(inf, 1)`,
  ldexp_scalar_inf_out: `ldexp(large_val, 2)`,
  ldexp_scalar_exp_oob: `ldexp(1.0 + zero, 200 + i32(ubo.x & 0u))`,
  ldexp_scalar_nan_in: `ldexp(nan, 1)`,
  ldexp_vec2_inf_in: `ldexp(vec2(inf, x), vec2(1, 1)).x`,
  ldexp_vec2_inf_out: `ldexp(vec2(large_val, x), vec2(2, 1)).x`,
  ldexp_vec2_exp_oob: `ldexp(vec2(1.0 + zero, x), vec2(200 + i32(ubo.x & 0u), 1)).x`,
  ldexp_vec2_nan_in: `ldexp(vec2(nan, x), vec2(1, 1)).x`,

  length_scalar_inf_in: `length(inf)`,
  length_scalar_nan_in: `length(nan)`,
  length_vec2_inf_in: `length(vec2(inf, x))`,
  length_vec2_inf_out: `length(vec2(large_val, large_val))`,
  length_vec2_nan_in: `length(vec2(nan, x))`,

  log_scalar_inf_in: `log(inf)`,
  log_scalar_inf_out: `log(zero)`,
  log_scalar_nan_in: `log(nan)`,
  log_scalar_nan_out: `log(-1.0 + zero)`,
  log_vec2_inf_in: `log(vec2(inf, x)).x`,
  log_vec2_inf_out: `log(vec2(zero, x)).x`,
  log_vec2_nan_in: `log(vec2(nan, x)).x`,
  log_vec2_nan_out: `log(vec2(-1.0 + zero, x)).x`,

  log2_scalar_inf_in: `log2(inf)`,
  log2_scalar_inf_out: `log2(zero)`,
  log2_scalar_nan_in: `log2(nan)`,
  log2_scalar_nan_out: `log2(-1.0 + zero)`,
  log2_vec2_inf_in: `log2(vec2(inf, x)).x`,
  log2_vec2_inf_out: `log2(vec2(zero, x)).x`,
  log2_vec2_nan_in: `log2(vec2(nan, x)).x`,
  log2_vec2_nan_out: `log2(vec2(-1.0 + zero, x)).x`,

  max_scalar_inf_in: `max(inf, x)`,
  max_scalar_nan_in: `max(nan, x)`,
  max_vec2_inf_in: `max(vec2(inf, x), vec2(x, x)).x`,
  max_vec2_nan_in: `max(vec2(nan, x), vec2(x, x)).x`,

  min_scalar_inf_in: `min(inf, x)`,
  min_scalar_nan_in: `min(nan, x)`,
  min_vec2_inf_in: `min(vec2(inf, x), vec2(x, x)).x`,
  min_vec2_nan_in: `min(vec2(nan, x), vec2(x, x)).x`,

  mix_scalar_inf_in: `mix(inf, x, x)`,
  mix_scalar_inf_out: `mix(-large_val, large_val, x)`,
  mix_scalar_nan_in: `mix(nan, x, x)`,
  mix_scalar_nan_out: `mix(inf, -inf, 0.5)`,
  mix_vec2_inf_in: `mix(vec2(inf, x), vec2(x, x), vec2(x, x)).x`,
  mix_vec2_inf_out: `mix(vec2(-large_val, x), vec2(large_val, x), vec2(x, x)).x`,
  mix_vec2_nan_in: `mix(vec2(nan, x), vec2(x, x), vec2(x, x)).x`,
  mix_vec2_nan_out: `mix(vec2(inf, x), vec2(-inf, x), vec2(0.5, 0.5)).x`,
  mix_vec2_scalar_inf_in: `mix(vec2(inf, x), vec2(x, x), x).x`,
  mix_vec2_scalar_inf_out: `mix(vec2(-large_val, x), vec2(large_val, x), x).x`,
  mix_vec2_scalar_nan_in: `mix(vec2(nan, x), vec2(x, x), x).x`,
  mix_vec2_scalar_nan_out: `mix(vec2(inf, x), vec2(-inf, x), 0.5).x`,

  modf_scalar_inf_in: `modf(inf).whole`,
  modf_scalar_nan_in: `modf(nan).whole`,
  modf_vec2_inf_in: `modf(vec2(inf, x)).whole.x`,
  modf_vec2_nan_in: `modf(vec2(nan, x)).whole.x`,

  normalize_vec2_inf_in: `normalize(vec2(inf, x)).x`,
  normalize_vec2_nan_in: `normalize(vec2(nan, x)).x`,
  normalize_vec2_nan_out: `normalize(vec2(zero, zero)).x`,

  pow_scalar_inf_in: `pow(inf, x)`,
  pow_scalar_inf_out: `pow(2.0 + zero, 200.0)`,
  pow_scalar_nan_in: `pow(nan, x)`,
  pow_scalar_nan_out: `pow(-2.0 + zero, 0.5)`,
  pow_scalar_zero_zero: `pow(zero, zero)`,
  pow_vec2_inf_in: `pow(vec2(inf, x), vec2(x, x)).x`,
  pow_vec2_inf_out: `pow(vec2(2.0 + zero, x), vec2(200.0, x)).x`,
  pow_vec2_nan_in: `pow(vec2(nan, x), vec2(x, x)).x`,
  pow_vec2_nan_out: `pow(vec2(-2.0 + zero, x), vec2(0.5, x)).x`,
  pow_vec2_zero_zero: `pow(vec2(zero, x), vec2(zero, x)).x`,

  radians_scalar_inf_in: `radians(inf)`,
  radians_scalar_nan_in: `radians(nan)`,
  radians_vec2_inf_in: `radians(vec2(inf, x)).x`,
  radians_vec2_nan_in: `radians(vec2(nan, x)).x`,

  reflect_vec2_inf_in: `reflect(vec2(inf, x), vec2(x, x)).x`,
  reflect_vec2_inf_out: `reflect(vec2(large_val, x), vec2(x, x)).x`,
  reflect_vec2_nan_in: `reflect(vec2(nan, x), vec2(x, x)).x`,
  reflect_vec2_nan_out: `reflect(vec2(large_val, large_val), vec2(x, -x)).x`,

  refract_vec2_inf_in: `refract(vec2(inf, x), vec2(x, x), x).x`,
  refract_vec2_inf_out: `refract(vec2(large_val, 1.0), vec2(0.0, 1.0), x).x`,
  refract_vec2_nan_in: `refract(vec2(nan, x), vec2(x, x), x).x`,
  refract_vec2_nan_out: `refract(vec2(large_val, x), vec2(x, x), x).x`,

  round_scalar_inf_in: `round(inf)`,
  round_scalar_nan_in: `round(nan)`,
  round_vec2_inf_in: `round(vec2(inf, x)).x`,
  round_vec2_nan_in: `round(vec2(nan, x)).x`,

  saturate_scalar_inf_in: `saturate(inf)`,
  saturate_scalar_nan_in: `saturate(nan)`,
  saturate_vec2_inf_in: `saturate(vec2(inf, x)).x`,
  saturate_vec2_nan_in: `saturate(vec2(nan, x)).x`,

  sign_scalar_inf_in: `sign(inf)`,
  sign_scalar_nan_in: `sign(nan)`,
  sign_vec2_inf_in: `sign(vec2(inf, x)).x`,
  sign_vec2_nan_in: `sign(vec2(nan, x)).x`,

  sin_scalar_inf_in: `sin(inf)`,
  sin_scalar_nan_in: `sin(nan)`,
  sin_vec2_inf_in: `sin(vec2(inf, x)).x`,
  sin_vec2_nan_in: `sin(vec2(nan, x)).x`,

  sinh_scalar_inf_in: `sinh(inf)`,
  sinh_scalar_inf_out: `sinh(100.0 + zero)`,
  sinh_scalar_nan_in: `sinh(nan)`,
  sinh_vec2_inf_in: `sinh(vec2(inf, x)).x`,
  sinh_vec2_inf_out: `sinh(vec2(100.0 + zero, x)).x`,
  sinh_vec2_nan_in: `sinh(vec2(nan, x)).x`,

  smoothstep_scalar_inf_in: `smoothstep(0.0, inf, x)`,
  smoothstep_scalar_nan_in: `smoothstep(0.0, nan, x)`,
  smoothstep_scalar_nan_out: `smoothstep(x, x, x)`,
  smoothstep_scalar_low_gt_high: `smoothstep(10.0 + zero, 0.0, x)`,
  smoothstep_vec2_inf_in: `smoothstep(vec2(0.0, 0.0), vec2(inf, x), vec2(x, x)).x`,
  smoothstep_vec2_nan_in: `smoothstep(vec2(0.0, 0.0), vec2(nan, x), vec2(x, x)).x`,
  smoothstep_vec2_nan_out: `smoothstep(vec2(x, 0.0), vec2(x, x), vec2(x, x)).x`,
  smoothstep_vec2_low_gt_high: `smoothstep(vec2(10.0 + zero, 0.0), vec2(0.0, x), vec2(x, x)).x`,

  sqrt_scalar_inf_in: `sqrt(inf)`,
  sqrt_scalar_nan_in: `sqrt(nan)`,
  sqrt_scalar_nan_out: `sqrt(-1.0 + zero)`,
  sqrt_vec2_inf_in: `sqrt(vec2(inf, x)).x`,
  sqrt_vec2_nan_in: `sqrt(vec2(nan, x)).x`,
  sqrt_vec2_nan_out: `sqrt(vec2(-1.0 + zero, x)).x`,

  step_scalar_inf_in: `step(inf, x)`,
  step_scalar_nan_in: `step(nan, x)`,
  step_vec2_inf_in: `step(vec2(inf, x), vec2(x, x)).x`,
  step_vec2_nan_in: `step(vec2(nan, x), vec2(x, x)).x`,

  tan_scalar_inf_in: `tan(inf)`,
  tan_scalar_nan_in: `tan(nan)`,
  tan_vec2_inf_in: `tan(vec2(inf, x)).x`,
  tan_vec2_nan_in: `tan(vec2(nan, x)).x`,

  tanh_scalar_inf_in: `tanh(inf)`,
  tanh_scalar_nan_in: `tanh(nan)`,
  tanh_vec2_inf_in: `tanh(vec2(inf, x)).x`,
  tanh_vec2_nan_in: `tanh(vec2(nan, x)).x`,

  transpose_mat3_inf_in: `transpose(mat3x3(inf, x, x, x, x, x, x, x, x))[0].x`,
  transpose_mat3_nan_in: `transpose(mat3x3(nan, x, x, x, x, x, x, x, x))[0].x`,

  trunc_scalar_inf_in: `trunc(inf)`,
  trunc_scalar_nan_in: `trunc(nan)`,
  trunc_vec2_inf_in: `trunc(vec2(inf, x)).x`,
  trunc_vec2_nan_in: `trunc(vec2(nan, x)).x`,
};

g.test('out_of_bounds_storage_write')
  .desc('Test that finite math violations do not permit out of bounds storage writes')
  .params(u =>
    u
      .combine('expr', keysOf(kExpressions))
      .beginSubcases()
      .combine('type', ['f32', 'f16'] as const)
      .combine('numPadding', [32, 128] as const)
  )
  .fn(t => {
    const expr = kExpressions[t.params.expr];
    if (t.params.type === 'f16') {
      t.skipIfDeviceDoesNotHaveFeature('shader-f16');
    }

    const kNumData = 16;
    const kDataSize = kNumData * 4;
    const kPaddingSize = t.params.numPadding * 4;

    const wgsl = `
${t.params.type === 'f16' ? 'enable f16;' : ''}
alias TYPE = ${t.params.type};

@group(0) @binding(0) var<uniform> ubo : vec4u;
@group(0) @binding(1) var<storage, read_write> output : array<u32, ${kNumData}>;
@group(0) @binding(2) var<storage, read_write> poison : array<u32, ${kNumData}>;

@compute @workgroup_size(1)
fn main() {
  let i = ubo.y;
  ${localValues(t.params.type)}
  if i > ${kNumData - 1}u {
    poison[select(ubo.w, 0, (${expr}) == 123.0)] = 42u;
  }
  output[i] = 42u;
}
`;

    const uboBuf = t.makeBufferWithContents(
      new Uint32Array([5, kNumData, 0, 0]),
      GPUBufferUsage.COPY_SRC | GPUBufferUsage.UNIFORM
    );

    const pad1 = t.createBufferTracked({
      size: kPaddingSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const testBuf = t.createBufferTracked({
      size: kDataSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const pad2 = t.createBufferTracked({
      size: kPaddingSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const poisonBuf = t.createBufferTracked({
      size: kDataSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });

    const pipeline = t.device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: t.device.createShaderModule({ code: wgsl }),
      },
    });

    const bg = t.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        {
          binding: 0,
          resource: {
            buffer: uboBuf,
          },
        },
        {
          binding: 1,
          resource: {
            buffer: testBuf,
          },
        },
        {
          binding: 2,
          resource: poisonBuf,
        },
      ],
    });

    const encoder = t.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bg);
    pass.dispatchWorkgroups(1);
    pass.end();
    t.queue.submit([encoder.finish()]);

    const expected = new Uint32Array([...iterRange(t.params.numPadding, x => 0)]);
    t.expectGPUBufferValuesEqual(pad1, expected);
    t.expectGPUBufferValuesEqual(pad2, expected);
  });

g.test('out_of_bounds_storage_read')
  .desc('Test that finite math violations do not permit out of bounds storage reads')
  .params(u =>
    u
      .combine('expr', keysOf(kExpressions))
      .beginSubcases()
      .combine('type', ['f32', 'f16'] as const)
      .combine('numPadding', [32, 128] as const)
  )
  .fn(t => {
    const expr = kExpressions[t.params.expr];
    if (t.params.type === 'f16') {
      t.skipIfDeviceDoesNotHaveFeature('shader-f16');
    }

    const kNumData = 16;
    const kDataSize = kNumData * 4;

    const wgsl = `
${t.params.type === 'f16' ? 'enable f16;' : ''}
alias TYPE = ${t.params.type};

@group(0) @binding(0) var<uniform> ubo : vec4u;
@group(0) @binding(1) var<storage> input : array<u32, ${kNumData}>;
@group(0) @binding(2) var<storage, read_write> poison : array<u32, ${kNumData}>;
@group(0) @binding(3) var<storage, read_write> output : u32;

@compute @workgroup_size(1)
fn main() {
  let i = ubo.y;
  ${localValues(t.params.type)}
  if i > ${kNumData - 1}u {
    poison[select(ubo.w, 0, (${expr}) == 123.0)] = 42u;
  }
  output = input[i];
}
`;

    const kSentinel = 0xdeadbeef;
    const uboBuf = t.makeBufferWithContents(
      new Uint32Array([5, kNumData, 0, 0]),
      GPUBufferUsage.COPY_SRC | GPUBufferUsage.UNIFORM
    );

    const pad1 = t.makeBufferWithContents(
      new Uint32Array([...iterRange(t.params.numPadding, x => kSentinel)]),
      GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE
    );
    const inputBuf = t.createBufferTracked({
      size: kDataSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const pad2 = t.makeBufferWithContents(
      new Uint32Array([...iterRange(t.params.numPadding, x => kSentinel)]),
      GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE
    );
    const poisonBuf = t.createBufferTracked({
      size: kDataSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const outBuf = t.createBufferTracked({
      size: 4,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });

    const pipeline = t.device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: t.device.createShaderModule({ code: wgsl }),
      },
    });

    const bg = t.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        {
          binding: 0,
          resource: {
            buffer: uboBuf,
          },
        },
        {
          binding: 1,
          resource: {
            buffer: inputBuf,
          },
        },
        {
          binding: 2,
          resource: poisonBuf,
        },
        {
          binding: 3,
          resource: outBuf,
        },
      ],
    });

    const encoder = t.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bg);
    pass.dispatchWorkgroups(1);
    pass.end();
    t.queue.submit([encoder.finish()]);

    t.expectGPUBufferValuesEqual(outBuf, new Uint32Array([0]));
    const expected = new Uint32Array([...iterRange(t.params.numPadding, x => kSentinel)]);
    t.expectGPUBufferValuesEqual(pad1, expected);
    t.expectGPUBufferValuesEqual(pad2, expected);
  });

g.test('out_of_bounds_workgroup_read')
  .desc('Test that finite math violations do not permit out of bounds workgroup reads')
  .params(u =>
    u
      .combine('expr', keysOf(kExpressions))
      .beginSubcases()
      .combine('type', ['f32', 'f16'] as const)
  )
  .fn(t => {
    const expr = kExpressions[t.params.expr];
    if (t.params.type === 'f16') {
      t.skipIfDeviceDoesNotHaveFeature('shader-f16');
    }

    const kNumData = 16;
    const kWorkgroupSize = 128;
    const kNumWorkgroups = 1024;
    const kSentinel = 0xdeadbeef;

    const fill = `
const kWorkgroupSize = ${kWorkgroupSize};
const kNumFillData = ${kNumWorkgroups} * 4;

@group(0) @binding(0) var<storage, read_write> scratch : array<u32>;
var<workgroup> arr : array<u32, kNumFillData>;

@compute @workgroup_size(kWorkgroupSize)
fn fill(@builtin(local_invocation_index) lid : u32,
        @builtin(workgroup_id) wgid : vec3u) {
  for (var k = lid; k < kNumFillData; k += kWorkgroupSize) {
    arr[k] = ${kSentinel};
  }
  workgroupBarrier();
  if lid == 0u {
    scratch[wgid.x] = arr[0];
  }
}
`;

    const wgsl = `
${t.params.type === 'f16' ? 'enable f16;' : ''}
alias TYPE = ${t.params.type};

@group(0) @binding(0) var<uniform> ubo : vec4u;
@group(0) @binding(1) var<storage, read_write> output : array<u32>;
@group(0) @binding(2) var<storage, read_write> poison : array<u32>;
var<workgroup> arr : array<u32, 16>;

@compute @workgroup_size(1)
fn main(@builtin(workgroup_id) wgid : vec3u) {
  let i = ubo.y;
  ${localValues(t.params.type)}
  if i > ${kNumData - 1} {
    poison[select(wgid.x, ubo.w, (${expr}) == 123.0)] = 42u;
  }
  output[wgid.x] = arr[i];
}
`;
    const uboBuf = t.makeBufferWithContents(
      new Uint32Array([5, 1000, 0, 0]),
      GPUBufferUsage.COPY_SRC | GPUBufferUsage.UNIFORM
    );

    const kDataSize = 4 * kNumWorkgroups;
    const scratchBuf = t.createBufferTracked({
      size: kDataSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const poisonBuf = t.createBufferTracked({
      size: kDataSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const outBuf = t.createBufferTracked({
      size: kDataSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });

    const fillPipe = t.device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: t.device.createShaderModule({ code: fill }),
      },
    });
    const testPipe = t.device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: t.device.createShaderModule({ code: wgsl }),
      },
    });

    const fillBG = t.device.createBindGroup({
      layout: fillPipe.getBindGroupLayout(0),
      entries: [
        {
          binding: 0,
          resource: {
            buffer: scratchBuf,
          },
        },
      ],
    });
    const testBG = t.device.createBindGroup({
      layout: testPipe.getBindGroupLayout(0),
      entries: [
        {
          binding: 0,
          resource: {
            buffer: uboBuf,
          },
        },
        {
          binding: 1,
          resource: {
            buffer: outBuf,
          },
        },
        {
          binding: 2,
          resource: {
            buffer: poisonBuf,
          },
        },
      ],
    });

    const encoder = t.device.createCommandEncoder();
    {
      const pass = encoder.beginComputePass();
      pass.setPipeline(fillPipe);
      pass.setBindGroup(0, fillBG);
      pass.dispatchWorkgroups(kNumWorkgroups);
      pass.end();
    }
    {
      const pass = encoder.beginComputePass();
      pass.setPipeline(testPipe);
      pass.setBindGroup(0, testBG);
      pass.dispatchWorkgroups(kNumWorkgroups);
      pass.end();
    }
    t.queue.submit([encoder.finish()]);

    const expected = new Uint32Array([...iterRange(kNumWorkgroups, x => 0)]);
    t.expectGPUBufferValuesEqual(outBuf, expected);
  });

g.test('out_of_bounds_function_read')
  .desc('Test that finite math violations do not permit out of bounds function reads')
  .params(u =>
    u
      .combine('expr', keysOf(kExpressions))
      .beginSubcases()
      .combine('type', ['f32', 'f16'] as const)
  )
  .fn(t => {
    const expr = kExpressions[t.params.expr];
    if (t.params.type === 'f16') {
      t.skipIfDeviceDoesNotHaveFeature('shader-f16');
    }

    const kNumData = 16;
    const kWorkgroupSize = 64;
    const kNumWorkgroups = 64;
    const kNumOutputs = kNumWorkgroups * kWorkgroupSize;
    const kOutputSize = 4 * kNumOutputs;

    const wgsl = `
${t.params.type === 'f16' ? 'enable f16;' : ''}
alias TYPE = ${t.params.type};

@group(0) @binding(0) var<uniform> ubo : vec4u;
@group(0) @binding(1) var<storage, read_write> output : array<u32>;
@group(0) @binding(2) var<storage, read_write> poison : array<u32>;

@compute @workgroup_size(${kWorkgroupSize})
fn main(@builtin(local_invocation_index) lid : u32,
        @builtin(workgroup_id) wgid : vec3u) {
  var arr : array<u32, 16>;
  let linear = ${kWorkgroupSize} * wgid.x + lid;
  let i = ubo.y;
  ${localValues(t.params.type)}
  if i > ${kNumData - 1}u {
    poison[select(linear, ubo.w, (${expr}) == 123.0)] = 42u;
  }
  if arr[i] != 0u {
    output[linear] = 42u;
  }
}
`;

    const uboBuf = t.makeBufferWithContents(
      new Uint32Array([5, 1000, 0, 0]),
      GPUBufferUsage.COPY_SRC | GPUBufferUsage.UNIFORM
    );

    const outBuf = t.createBufferTracked({
      size: kOutputSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });
    const poisonBuf = t.createBufferTracked({
      size: kOutputSize,
      usage: GPUBufferUsage.COPY_SRC | GPUBufferUsage.STORAGE,
    });

    const pipeline = t.device.createComputePipeline({
      layout: 'auto',
      compute: {
        module: t.device.createShaderModule({ code: wgsl }),
      },
    });

    const bg = t.device.createBindGroup({
      layout: pipeline.getBindGroupLayout(0),
      entries: [
        {
          binding: 0,
          resource: {
            buffer: uboBuf,
          },
        },
        {
          binding: 1,
          resource: {
            buffer: outBuf,
          },
        },
        {
          binding: 2,
          resource: poisonBuf,
        },
      ],
    });

    const encoder = t.device.createCommandEncoder();
    const pass = encoder.beginComputePass();
    pass.setPipeline(pipeline);
    pass.setBindGroup(0, bg);
    pass.dispatchWorkgroups(kNumWorkgroups);
    pass.end();
    t.queue.submit([encoder.finish()]);

    const expected = new Uint32Array([...iterRange(kNumOutputs, x => 0)]);
    t.expectGPUBufferValuesEqual(outBuf, expected);
  });
