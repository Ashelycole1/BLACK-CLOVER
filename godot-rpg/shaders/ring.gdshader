shader_type spatial;
render_mode unshaded, cull_disabled, shadows_disabled, depth_draw_never, blend_add;
// Resonance: sound made visible. A flat quad, rings travel outward with "t" 0..1.
instance uniform float t = 0.0;
instance uniform vec4 tint : source_color = vec4(1.0, 0.62, 0.20, 1.0);
instance uniform float rings = 3.0;
instance uniform float fill = 0.0;   // telegraph discs use a filled centre

void fragment() {
	vec2 p = UV * 2.0 - 1.0;
	float r = length(p);
	float a = atan(p.y, p.x);
	float body = 0.0;
	for (int i = 0; i < 3; i++) {
		if (float(i) >= rings) break;
		float q = t - float(i) * 0.13;
		if (q <= 0.0) continue;
		float w = mix(0.050, 0.016, q);
		float wob = sin(a * 9.0 + float(i) * 2.0 + t * 6.0) * 0.006;
		body += smoothstep(w, 0.0, abs(r - q - wob)) * (1.0 - q) * (1.0 - float(i) * 0.25);
	}
	float disc = fill * (smoothstep(1.0, 0.97, r) * 0.22 + smoothstep(0.05, 0.0, abs(r - 0.97)) * 0.9 + smoothstep(t, t - 0.03, r) * 0.35 * step(r, 1.0));
	ALBEDO = tint.rgb * (body * 2.2 + disc);
	ALPHA = clamp(body + disc, 0.0, 1.0) * step(r, 1.0);
}
