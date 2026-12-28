shader_type spatial;
render_mode cull_disabled, ambient_light_disabled, specular_disabled;
#include "toon.gdshaderinc"
uniform sampler2DArray detail : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D strand : source_color, filter_linear_mipmap, repeat_disable;
uniform vec3 shade_tint : source_color = vec3(0.50, 0.60, 0.66);
uniform vec3 sky_tint : source_color = vec3(0.80, 0.88, 0.80);
uniform float sway = 0.30;
varying vec3 wpos;
varying float sky;
varying float tip;

void vertex() {
	vec3 origin = MODEL_MATRIX[3].xyz;
	vec3 w = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	float a = COLOR.a;
	float gust = sin(TIME * 0.9 + w.x * 0.16 + w.z * 0.11) * 0.5 + 0.6;
	float flut = sin(TIME * 2.7 + w.x * 1.3 + w.z * 1.7 + origin.x);
	vec3 off = vec3(0.75, 0.0, -0.45) * (gust + flut * 0.28) * a * a * sway * wind_strength;
	off.y -= length(off.xz) * 0.25;
	VERTEX = (inverse(MODEL_MATRIX) * vec4(w + off, 1.0)).xyz;
	wpos = w;
	sky = normalize(MODEL_NORMAL_MATRIX * NORMAL).y;
	tip = a;
}

void fragment() {
	float layer = floor(UV2.x + 0.5);
	vec3 c = to_linear(COLOR.rgb);
	if (layer > 11.5) {
		vec4 t = texture(strand, UV);
		// smaller mip levels thin the leaves out, so ask for less coverage far away
		if (t.a < mix(0.42, 0.16, smoothstep(8.0, 34.0, length(VERTEX)))) discard;
		c *= to_linear(t.rgb * 1.12);
	} else {
		c *= to_linear(texture(detail, vec3(UV, layer)).rgb * 1.25);
	}
	vec3 glow = vec3(0.0);
	vec3 h = apply_hush(c, wpos, glow);
	float ao = mix(0.45, 1.0, UV2.y);
	NORMAL = FRONT_FACING ? NORMAL : -NORMAL;
	glow += h * mix(shade_tint, sky_tint, sky * 0.5 + 0.5) * ao * 0.66;
	ALBEDO = h * ao;
	EMISSION = glow;
}

void light() {
	// leaves pass light: wrap generously and add a little transmission
	float n = dot(NORMAL, LIGHT);
	float t = pow(clamp(dot(-LIGHT, VIEW), 0.0, 1.0), 3.0) * 0.35;
	DIFFUSE_LIGHT += (smoothstep(-0.45, 0.25, n) * 0.85 + t) * ATTENUATION * LIGHT_COLOR / PI;
}
