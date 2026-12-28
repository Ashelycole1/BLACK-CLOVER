shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never;
// Drifting mist sheet. Only a handful are placed; overdraw is expensive on integrated GPUs.
uniform sampler2D noise : filter_linear, repeat_enable;
uniform float density = 0.55;
global uniform float hush;
global uniform vec4 mist_color : source_color;
varying vec3 wpos;

void vertex() { wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz; }

void fragment() {
	float n = texture(noise, wpos.xz * 0.022 + vec2(TIME * 0.010, TIME * 0.004) + wpos.y * 0.03).r;
	float e = smoothstep(0.0, 0.35, UV.x) * smoothstep(1.0, 0.65, UV.x) * smoothstep(0.0, 0.45, UV.y) * smoothstep(1.0, 0.55, UV.y);
	float near = smoothstep(2.0, 9.0, length(VERTEX));
	ALBEDO = mist_color.rgb * 1.06;
	ALPHA = smoothstep(0.34, 0.72, n) * e * near * density * mix(0.22, 1.0, hush);
}
