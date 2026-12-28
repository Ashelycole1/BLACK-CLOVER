shader_type spatial;
render_mode cull_back, ambient_light_disabled, specular_disabled;
#include "toon.gdshaderinc"
// control: R worn path, G cobbles, B baked occlusion, A baked sun visibility.
uniform sampler2D control : filter_linear_mipmap, repeat_disable;
uniform sampler2DArray detail : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D noise : filter_linear_mipmap, repeat_enable;
uniform vec3 path_color : source_color = vec3(0.72, 0.62, 0.46);
uniform vec3 cobble_color : source_color = vec3(0.73, 0.70, 0.63);
uniform vec3 mud_color : source_color = vec3(0.52, 0.47, 0.37);
uniform vec3 rock_color : source_color = vec3(0.56, 0.56, 0.53);
uniform vec3 shade_tint : source_color = vec3(0.46, 0.55, 0.70);
uniform vec3 sky_tint : source_color = vec3(0.78, 0.85, 0.86);
varying vec3 wpos;
varying vec3 wn;
varying float sun_vis;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	wn = normalize(MODEL_NORMAL_MATRIX * NORMAL);
}

void fragment() {
	vec4 m = texture(control, UV);
	vec3 n1 = texture(noise, wpos.xz * 0.045).rgb;
	vec3 n2 = texture(noise, wpos.xz * 0.31).rgb;
	vec3 c = to_linear(COLOR.rgb);
	// painted grass: broad blotches plus short strokes
	c *= 0.80 + 0.30 * smoothstep(0.35, 0.65, n1.r) + 0.20 * smoothstep(0.52, 0.60, n2.g) - 0.12 * smoothstep(0.60, 0.68, n2.b);
	float slope = 1.0 - wn.y;
	c = mix(c, to_linear(rock_color) * (0.8 + 0.4 * n2.r), smoothstep(0.30, 0.42, slope + (n2.g - 0.5) * 0.12));
	c = mix(c, to_linear(mud_color) * (0.85 + 0.3 * n2.g), 1.0 - smoothstep(0.10, 0.62, wpos.y + (n1.g - 0.5) * 0.5));
	float edge = (n2.r - 0.5) * 0.55;
	vec3 path = to_linear(path_color) * (0.82 + 0.34 * n2.g) * (1.0 - 0.22 * smoothstep(0.62, 0.70, n2.b));
	c = mix(c, path, smoothstep(0.38, 0.56, m.r + edge));
	vec3 cob = to_linear(cobble_color) * to_linear(texture(detail, vec3(wpos.xz * 0.36, 11.0)).rgb * 1.22);
	c = mix(c, cob, smoothstep(0.42, 0.55, m.g + edge * 0.6));
	vec3 glow = vec3(0.0);
	vec3 h = apply_hush(c, wpos, glow);
	float ao = m.b;
	sun_vis = mix(0.16, 1.0, smoothstep(0.35, 0.65, m.a));
	glow += h * mix(shade_tint, sky_tint, 0.55 + 0.45 * wn.y) * ao * 0.62;
	ALBEDO = h * mix(0.6, 1.0, ao) * sun_vis;
	EMISSION = glow;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	DIFFUSE_LIGHT += (LIGHT_IS_DIRECTIONAL ? smoothstep(0.0, 0.42, n) : max(n, 0.0)) * ATTENUATION * LIGHT_COLOR / PI;
}
