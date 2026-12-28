shader_type spatial;
render_mode unshaded, cull_front, shadows_disabled;
// Inverted hull, kept thin: width is steady on screen up close and fades out with distance.
uniform float width_px = 1.5;
uniform vec3 ink : source_color = vec3(0.13, 0.09, 0.12);
instance uniform float dissolve : instance_index(0) = 0.0;

void vertex() {
	vec4 clip = PROJECTION_MATRIX * (MODELVIEW_MATRIX * vec4(VERTEX, 1.0));
	vec3 n = normalize(MODELVIEW_NORMAL_MATRIX * NORMAL);
	vec2 off = normalize(mat2(PROJECTION_MATRIX) * n.xy + vec2(1e-5));
	float w = width_px * smoothstep(26.0, 5.0, clip.w) * min(clip.w, 6.5) / 6.5;
	clip.xy += off * (w * 2.0 / VIEWPORT_SIZE) * max(clip.w, 0.4) * (UV2.x > 13.5 ? 0.7 : 1.0) * smoothstep(0.0, 0.05, 1.0 - dissolve);
	POSITION = clip;
}

void fragment() {
	if (dissolve > 0.02) discard;
	ALBEDO = mix(ink, pow(COLOR.rgb, vec3(2.2)) * 0.22, 0.55);
}
