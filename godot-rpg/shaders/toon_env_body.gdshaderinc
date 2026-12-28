#include "toon.gdshaderinc"
// Buildings and props: one material, one draw call per piece. Detail comes from a texture array layer.
uniform sampler2DArray detail : source_color, filter_linear_mipmap, repeat_enable;
uniform vec3 shade_tint : source_color = vec3(0.50, 0.56, 0.72);
uniform vec3 sky_tint : source_color = vec3(0.72, 0.80, 0.86);
uniform float glow_energy = 1.05;
varying vec3 wpos;
varying float sky;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	sky = normalize(MODEL_NORMAL_MATRIX * NORMAL).y;
}

void fragment() {
#ifdef NEAR_FADE
	// screen-door fade so a stone or post beside the camera never hides a fight
	float keep = smoothstep(1.2, 3.4, length(VERTEX));
	vec2 cell = mod(FRAGCOORD.xy, 4.0);
	float order = mod(cell.x * 5.0 + cell.y * 7.0 + floor(cell.x * 0.5) * 3.0, 16.0) / 16.0;
	if (keep < order + 0.03) discard;
#endif
	float layer = floor(UV2.x + 0.5);
	vec3 c = to_linear(COLOR.rgb);
	vec3 glow = vec3(0.0);
	if (layer > 14.5) {
		ALBEDO = vec3(0.0);
		glow = c * glow_energy;
#ifdef NEAR_FADE
		glow *= keep;
#endif
	} else {
		c *= to_linear(texture(detail, vec3(UV, layer)).rgb * 1.25);
		float ao = UV2.y;
		vec3 amb = mix(shade_tint, sky_tint, sky * 0.5 + 0.5);
		vec3 h = apply_hush(c, wpos, glow);
		glow += h * amb * mix(0.32, 1.0, ao) * 0.62;
		ALBEDO = h * mix(0.55, 1.0, ao);
	}
	EMISSION = glow;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	DIFFUSE_LIGHT += (LIGHT_IS_DIRECTIONAL ? ramp(n) : smoothstep(-0.1, 0.5, n)) * ATTENUATION * LIGHT_COLOR / PI;
}
