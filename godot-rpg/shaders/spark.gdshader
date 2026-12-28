shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never, depth_test_disabled, blend_add;
instance uniform float t = 0.0;
void vertex() {
	MODELVIEW_MATRIX = VIEW_MATRIX * mat4(INV_VIEW_MATRIX[0] * length(MODEL_MATRIX[0]), INV_VIEW_MATRIX[1] * length(MODEL_MATRIX[1]), INV_VIEW_MATRIX[2], MODEL_MATRIX[3]);
}
void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	float a = atan(p.y, p.x);
	float spike = pow(abs(cos(a * 3.0 + 0.4)), 14.0) * 0.8 + 0.2;
	float star = smoothstep(spike * (0.35 + t * 0.7), 0.0, r) * (1.0 - t);
	float ring = smoothstep(0.07, 0.0, abs(r - t * 0.95)) * (1.0 - t);
	ALBEDO = mix(vec3(1.0, 0.60, 0.20), vec3(1.0, 0.95, 0.80), star);
	ALPHA = clamp(star * 1.3 + ring, 0.0, 1.0);
}
