shader_type spatial;
render_mode unshaded, shadows_disabled, depth_draw_never;
instance uniform float strength = 0.5;
void fragment() {
	float r = length(UV * 2.0 - 1.0);
	ALBEDO = vec3(0.07, 0.11, 0.17);
	ALPHA = smoothstep(1.0, 0.35, r) * strength;
}
