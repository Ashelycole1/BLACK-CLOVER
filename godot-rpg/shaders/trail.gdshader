shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never, blend_add;
void fragment() {
	float edge = smoothstep(0.0, 0.25, UV.y);
	ALBEDO = COLOR.rgb;
	ALPHA = COLOR.a * edge * (0.35 + 0.65 * smoothstep(0.55, 0.95, UV.y));
}
