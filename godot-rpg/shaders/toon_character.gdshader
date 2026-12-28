shader_type spatial;
render_mode cull_back, ambient_light_disabled, specular_disabled;
#include "toon.gdshaderinc"
// Characters: face sheet, fabric detail, rim light, hit flash and dissolve.
uniform sampler2DArray detail : source_color, filter_linear_mipmap, repeat_enable;
uniform sampler2D face : source_color, filter_linear_mipmap, repeat_disable;
uniform sampler2D noise : filter_linear, repeat_enable;
uniform vec3 shade_tint : source_color = vec3(0.60, 0.58, 0.74);
uniform vec3 sky_tint : source_color = vec3(0.84, 0.87, 0.90);
uniform vec3 rim_color : source_color = vec3(1.0, 0.86, 0.66);
uniform float rim_strength = 0.35;
uniform float hush_resist = 1.0;     // the hero keeps most of her colour
uniform float exposure = 1.0;           // lifts very dark costumes out of the mist
uniform float glow_energy = 1.6;
instance uniform float blink : instance_index(1) = 0.0;
instance uniform float flash : instance_index(2) = 0.0;
instance uniform float dissolve : instance_index(0) = 0.0;
instance uniform float charge : instance_index(3) = 0.0;  // resonance glow on weapon inlays, telegraph glow on enemies
instance uniform vec4 charge_color : source_color, instance_index(4) = vec4(1.0, 0.62, 0.18, 1.0);
varying vec3 wpos;
varying float sky;
varying float layer_v;

void vertex() {
	wpos = (MODEL_MATRIX * vec4(VERTEX, 1.0)).xyz;
	sky = normalize(MODEL_NORMAL_MATRIX * NORMAL).y;
	layer_v = UV2.x;
}

void fragment() {
	float layer = floor(layer_v + 0.5);
	vec3 c = to_linear(COLOR.rgb) * exposure;
	vec3 glow = vec3(0.0);
	if (layer > 14.5) {
		glow = c * (glow_energy * (0.55 + charge * 1.6));
		c *= 0.3;
	} else if (layer > 13.5) {
		vec2 fuv = vec2(UV.x * 0.5 + (blink > 0.5 ? 0.5 : 0.0), UV.y);
		vec4 f = texture(face, fuv);
		c = mix(c, f.rgb, f.a);
	} else {
		c *= to_linear(texture(detail, vec3(UV, min(layer, 11.0))).rgb * 1.25);
	}
	if (dissolve > 0.0) {
		float n = texture(noise, wpos.xz * 0.55 + wpos.y * 0.4).g + (wpos.y - NODE_POSITION_WORLD.y) * 0.10;
		float e = n - dissolve * 1.35;
		if (e < 0.0) discard;
		glow += vec3(1.0, 0.62, 0.2) * smoothstep(0.09, 0.0, e) * 1.6;
	}
	float ao = mix(0.45, 1.0, UV2.y);
	vec3 ring = vec3(0.0);
	vec3 h = mix(c, apply_hush(c, wpos, ring), hush_resist);
	vec3 amb = mix(shade_tint, sky_tint, sky * 0.5 + 0.5);
	float rim = pow(1.0 - clamp(dot(NORMAL, VIEW), 0.0, 1.0), 3.5);
	glow += h * amb * ao * 0.60 + rim * rim_strength * rim_color * (sky * 0.5 + 0.5) * ao * (h + 0.12);
	glow += charge_color.rgb * charge * rim * 1.4;
	glow = mix(glow, vec3(1.0, 0.93, 0.8), flash * 0.45);
	ALBEDO = h * ao * (1.0 - flash * 0.45);
	EMISSION = glow;
}

void light() {
	float n = dot(NORMAL, LIGHT);
	if (LIGHT_IS_DIRECTIONAL && layer_v > 13.5 && layer_v < 14.5) {
		// faces keep one soft gradient: hard steps would cut across the nose
		DIFFUSE_LIGHT += mix(0.45, 1.0, smoothstep(-0.7, 0.6, n)) * ATTENUATION * LIGHT_COLOR / PI;
	} else {
		DIFFUSE_LIGHT += (LIGHT_IS_DIRECTIONAL ? ramp(n + 0.05) : smoothstep(-0.1, 0.5, n)) * ATTENUATION * LIGHT_COLOR / PI;
	}
}
