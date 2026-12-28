// Shared toon helpers. Vertex colours and UV2 are packed by tools/blender (see docs/ASSET_STANDARDS.md):
//   COLOR.rgb = sRGB tint, COLOR.a = wind weight, UV2.x = detail layer, UV2.y = ambient occlusion.
global uniform float hush;          // 1 = sound and colour swallowed, 0 = restored
global uniform vec3 toll_origin;    // where the bell was struck
global uniform float toll_radius;   // travelling ring; colour returns behind it
global uniform vec4 mist_color : source_color;
global uniform float wind_strength;

vec3 to_linear(vec3 c) { return pow(c, vec3(2.2)); }

// Two soft-edged steps: enough shape for round forms, still reads as cel shading.
float ramp(float ndl) {
	return smoothstep(-0.06, 0.10, ndl) * 0.72 + smoothstep(0.42, 0.58, ndl) * 0.28;
}

// Hush drains colour toward the mist tone. Returns rgb and adds the amber front of the ring to glow.
vec3 apply_hush(vec3 c, vec3 world, inout vec3 glow) {
	float d = distance(world.xz, toll_origin.xz);
	float restored = 1.0 - smoothstep(toll_radius - 7.0, toll_radius, d);
	float h = hush * (1.0 - restored);
	float g = dot(c, vec3(0.30, 0.55, 0.15));
	c = mix(c, mix(vec3(g), mist_color.rgb * (g * 1.15 + 0.04), 0.45), h * 0.68);
	float ring = smoothstep(toll_radius - 3.2, toll_radius - 0.5, d) * (1.0 - smoothstep(toll_radius - 0.5, toll_radius, d));
	glow += vec3(1.0, 0.58, 0.16) * ring * 1.3 * step(0.01, toll_radius) * step(0.01, hush);
	return c;
}
