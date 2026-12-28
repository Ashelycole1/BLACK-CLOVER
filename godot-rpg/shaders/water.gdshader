shader_type spatial;
render_mode cull_back, unshaded, shadows_disabled;
#include "toon.gdshaderinc"
// Flat stylised lake: depth-tinted by a baked height lookup, drifting streaks, soft shore foam.
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform sampler2D shore_map : filter_linear, repeat_disable;  // R = terrain height remapped -2..1
uniform float half_size = 66.0;
uniform vec3 deep : source_color = vec3(0.16, 0.38, 0.43);
uniform vec3 shallow : source_color = vec3(0.42, 0.66, 0.62);
uniform vec3 sky_reflect : source_color = vec3(0.86, 0.84, 0.76);
uniform float daylight = 1.0;
varying vec3 wpos;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
}

void fragment() {
	vec2 uv = wpos.xz / (half_size * 2.0) + 0.5;
	float inside = step(0.0, uv.x) * step(uv.x, 1.0) * step(0.0, uv.y) * step(uv.y, 1.0);
	float ground = mix(-2.0, texture(shore_map, uv).r * 3.0 - 2.0, inside);
	float depth = clamp(-ground, 0.0, 2.0);
	float t = TIME * 0.018;
	float a = texture(noise, wpos.xz * vec2(0.030, 0.085) + vec2(t, t * 0.6)).g;
	float b = texture(noise, wpos.xz * vec2(0.055, 0.14) - vec2(t * 1.3, t * 0.4)).b;
	float streak = smoothstep(0.60, 0.66, a * 0.62 + b * 0.42);
	vec3 V = normalize(CAMERA_POSITION_WORLD - wpos);
	float fres = pow(1.0 - clamp(V.y, 0.0, 1.0), 3.0);
	vec3 c = mix(shallow, deep, smoothstep(0.0, 1.5, depth));
	c = mix(c, sky_reflect, fres * 0.55 + streak * (0.18 + fres * 0.25));
	float foam = smoothstep(0.30, 0.04, depth + (a - 0.5) * 0.34 + sin(TIME * 0.9 + a * 9.0) * 0.03);
	c = mix(c, vec3(0.93, 0.95, 0.90), foam * 0.75);
	vec3 glow = vec3(0.0);
	c = apply_hush(c, wpos, glow);
	ALBEDO = c * daylight + glow;
	ALPHA = clamp(0.62 + depth * 0.7 + fres * 0.4 + foam * 0.4, 0.0, 1.0);
}
